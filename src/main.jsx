import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/caveat/latin-500.css";
import "./styles/base.css";
import "./styles/landing.css";
import "./styles/dark.css";
import {
  limits,
  sanitizeMultiLine,
  sanitizeSingleLine,
  unfinishedBasic,
} from "../shared/text.mjs";
import { Home } from "./features/Home";
import {
  Alert,
  Footer,
  Header,
  Loading,
  Unavailable,
  useAction,
} from "./components/ui";
import { ToastProvider, useToast } from "./components/Toast";
import {
  api,
  go,
  flush,
  hasUnsaved,
  discardUnsaved,
  editorPages,
  loadData,
  parseHashRoute,
  peekRouteCache,
  primeRouteCache,
  clearRouteCache,
} from "./api/client";
import { consumeCalendarSource } from "./utils/calendarReminder";

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash === "#how") {
  history.replaceState(null, "", location.pathname + location.search);
}
window.scrollTo(0, 0);

const route = () => parseHashRoute(location.hash).cleanPath;
const legalPage = (page) => ["terms", "privacy"].includes(page);
const legacyAuthPages = new Set(["login", "register", "account"]);

const pageModuleCache = new Map();

function loadPage(page) {
  const key = legalPage(page)
    ? "legal"
    : page === "letters"
      ? "letters"
      : page === "read"
        ? "read"
        : page === "create" || editorPages.includes(page)
          ? "compose"
          : "";
  if (!key) return Promise.resolve(undefined);
  if (pageModuleCache.has(key)) return Promise.resolve(pageModuleCache.get(key));
  const loader =
    key === "legal"
      ? import("./features/Legal")
      : key === "letters"
        ? import("./features/Letters")
        : key === "read"
          ? import("./features/Read")
          : import("./features/Compose");
  return loader.then((mod) => {
    pageModuleCache.set(key, mod);
    return mod;
  });
}

function peekPageModule(page) {
  const key = legalPage(page)
    ? "legal"
    : page === "letters"
      ? "letters"
      : page === "read"
        ? "read"
        : page === "create" || editorPages.includes(page)
          ? "compose"
          : "";
  return key ? pageModuleCache.get(key) || null : null;
}

const titles = {
  create: "Write a letter",
  letters: "My Letters",
  read: "You have a letter",
  extras: "Gifts & media",
  opening: "Opening style",
  write: "Write",
  style: "Personalize",
  preview: "Preview",
  terms: "Terms of Service",
  privacy: "Privacy Policy",
};

// Only screen names belong in analytics. Hash routes can contain share keys.
function analyticsPage(page) {
  if (!page) return "/";
  return Object.hasOwn(titles, page) ? "/" + page : null;
}

function cleanPageView({ type, url }) {
  if (type !== "pageview") return null;
  const { pathname } = new URL(url, location.origin);
  const path = analyticsPage(pathname.slice(1));
  return path ? { type, url: location.origin + path } : null;
}

function draftContent(draft) {
  return {
    to: sanitizeSingleLine(draft.to, limits.to),
    sender: sanitizeSingleLine(draft.sender, limits.sender),
    greeting: sanitizeSingleLine(draft.greeting, limits.greeting),
    message: sanitizeMultiLine(draft.message, limits.message),
    signature: sanitizeSingleLine(draft.signature, limits.signature),
    signText: sanitizeSingleLine(draft.signText || "", limits.signText),
    signStyle: draft.signStyle || "None",
    ps: sanitizeMultiLine(draft.ps || "", limits.ps),
    psMode: draft.psMode || "scratch",
    psPin: draft.psPin || "",
    signMark: draft.signMark || "None",
    handSign: Array.isArray(draft.handSign) ? draft.handSign : [],
  };
}

function App({ bootstrap }) {
  const [view, setView] = useState({ path: route(), loading: true });
  const [desk, setDesk] = useState(null);
  const toast = useToast();
  const { busy, run, error, clearError } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });
  const { path, loading, data } = view;
  const [page, id] = path.split("/");
  const home = !page;
  const screen = loading || view.error ? null : analyticsPage(page);
  const current = useRef(view);
  current.current = view;
  const main = useRef();
  const generation = useRef(0);
  const firstRequest = useRef(bootstrap);

  async function createLetter(kind, occasion, step = "write", draft) {
    const result = await api("new", {
      kind,
      occasion,
      draft,
      withDesk: true,
    });
    if (result.desk) setDesk(result.desk);
    const nextPath = step + "/" + result.data.id;
    firstRequest.current = { path: nextPath, initial: { value: result } };
    go(nextPath);
  }

  async function leaveDraft() {
    await flush();
    if (!hasUnsaved()) return true;
    if (!window.confirm("Leave without saving your latest changes?"))
      return false;
    discardUnsaved();
    return true;
  }

  async function navigate() {
    const request = ++generation.current;
    consumeCalendarSource();
    let path = route();
    let [page, id] = path.split("/");
    if (page === "how") {
      history.replaceState(null, "", location.pathname + location.search);
      window.scrollTo(0, 0);
      path = "";
      page = "";
      id = undefined;
    }
    if (legacyAuthPages.has(page)) {
      if (page === "account") {
        go("letters");
        return;
      }
      const target = path.slice(page.length + 1);
      if (target === "letters" || target === "create" || editorPages.includes(target.split("/")[0])) {
        go(target);
      } else {
        go("");
      }
      return;
    }
    if (!(await leaveDraft())) {
      history.replaceState(null, "", "#" + current.current.path);
      return;
    }
    if (request !== generation.current) return;

    function resolveTarget(viewData) {
      if (page && page !== "read" && !legalPage(page)) {
        if (page === "create") {
          return null;
        } else if (page === "occasion") {
          return id ? "write/" + id : "create";
        } else if (editorPages.includes(page)) {
          if (viewData.status !== "draft" && page !== "preview")
            return "preview/" + id;
          if (
            page !== "write" &&
            viewData.status === "draft" &&
            Boolean(unfinishedBasic(viewData))
          )
            return "write/" + id;
        } else if (page !== "letters") {
          return "";
        }
      }
      return null;
    }

    const first = firstRequest.current;
    firstRequest.current = null;
    const cached = first?.path === path ? null : peekRouteCache(path);
    const cachedMod = peekPageModule(page);
    const canServeSwr =
      Boolean(cached && cachedMod) &&
      (page === "letters" ||
        (editorPages.includes(page) &&
          (cached.data?.status === "draft" || page === "preview")));

    if (canServeSwr) {
      const redirect = resolveTarget(cached.data);
      if (redirect !== null) {
        go(redirect);
        return;
      }
      if (cached.desk) setDesk(cached.desk);
      setView({
        path,
        data: cached.data,
        components: cachedMod,
        loading: false,
      });
      // Silent background revalidation (Stale-While-Revalidate)
      loadData(path)
        .then((res) => {
          if (request !== generation.current) return;
          const payload = res.value || res;
          if (payload.desk) setDesk(payload.desk);
          const freshData = payload.data !== undefined ? payload.data : payload;
          const freshRedirect = resolveTarget(freshData);
          if (freshRedirect !== null) {
            go(freshRedirect);
            return;
          }
          // For My Letters or Preview, apply fresh server state cleanly;
          // for an active draft step, avoid clobbering in-progress edits if already up to date.
          if (
            page === "letters" ||
            page === "preview" ||
            Number(freshData?.updated || 0) > Number(cached.data?.updated || 0)
          ) {
            setView({
              path,
              data: freshData,
              components: cachedMod,
              loading: false,
            });
          }
        })
        .catch((err) => {
          if (request !== generation.current) return;
          if (err?.status === 404) {
            setView({ path, error: err, loading: false });
          }
        });
      return;
    }

    setView({ path, loading: true });
    try {
      const [result, components] = await Promise.all([
        first?.path === path ? first.initial : loadData(path),
        loadPage(page),
      ]);
      if (request !== generation.current) return;
      if (result.error) throw result.error;
      const payload = result.value || result;
      if (payload.desk) setDesk(payload.desk);
      const viewData = payload.data !== undefined ? payload.data : payload;
      primeRouteCache(path, viewData, payload.desk || null);

      const redirect = resolveTarget(viewData);
      if (redirect !== null) return go(redirect);
      setView({ path, data: viewData, components, loading: false });
    } catch (err) {
      if (request !== generation.current) return;
      setView({ path, error: err, loading: false });
    }
  }

  useEffect(() => {
    navigate();
    function restore(e) {
      if (e.persisted) navigate();
    }
    function unload(e) {
      if (hasUnsaved()) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("hashchange", navigate);
    window.addEventListener("pageshow", restore);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("beforeunload", unload);
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    document.title = titles[page]
      ? titles[page] + " · A Letter Closer"
      : "A Letter Closer";
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    async function checkDesk() {
      if (document.visibilityState !== "visible" || route() !== path) return;
      try {
        const result = await api("desk");
        if (
          result.desk?.id &&
          desk?.id &&
          result.desk.id !== desk.id &&
          path === route()
        ) {
          discardUnsaved();
          clearRouteCache();
          setDesk(result.desk);
          navigate();
        }
      } catch {
        /* Keep an offline draft available for retry. */
      }
    }
    document.addEventListener("visibilitychange", checkDesk);
    return () => document.removeEventListener("visibilitychange", checkDesk);
  }, [view, desk]);

  async function start(kind, occasion = null) {
    await createLetter(kind, occasion);
  }

  function content() {
    if (view.error)
      return (
        <Unavailable
          error={view.error}
          shared={page === "read"}
          retry={navigate}
        />
      );
    if (home)
      return (
        <Home
          start={(kind, occasion) => run(() => start(kind, occasion))}
          busy={busy || loading}
          error={error}
          onDismissError={clearError}
        />
      );
    if (loading) return <Loading />;
    if (legalPage(page)) return <view.components.LegalPage doc={page} />;
    if (page === "create")
      return (
        <view.components.CreateLetter
          onStart={(draft, step) =>
            createLetter(
              draft.kind,
              draft.occasion,
              step,
              draftContent(draft),
            )
          }
        />
      );
    if (page === "read")
      return <view.components.Receiver token={id} design={data} />;
    if (page === "letters")
      return (
        <view.components.Collection
          initial={data}
          desk={desk}
          onDeskChange={(nextDesk) => {
            if (nextDesk) setDesk(nextDesk);
            navigate();
          }}
          start={start}
        />
      );
    return <view.components.Compose initial={data} page={page} />;
  }

  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current.focus();
        }}
      >
        Skip to content
      </a>
      <Header key={"header-" + path} page={page} />
      <main key={path} id="main" ref={main} tabIndex={-1}>
        {!home && <Alert error={error} onDismiss={clearError} />}
        {content()}
      </main>
      <Footer />
      {import.meta.env.VITE_VERCEL_ENV === "production" && (
        <Analytics route={screen} path={screen} beforeSend={cleanPageView} />
      )}
    </>
  );
}

export function mount(bootstrap) {
  createRoot(document.getElementById("root")).render(
    <ToastProvider>
      <App bootstrap={bootstrap} />
    </ToastProvider>,
  );
}
