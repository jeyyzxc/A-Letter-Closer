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
  unfinished,
} from "../shared/model.mjs";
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
} from "./api/client";

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash === "#how") {
  history.replaceState(null, "", location.pathname + location.search);
}
window.scrollTo(0, 0);

const route = () => location.hash.slice(1);
const authPage = (page) => ["register", "login"].includes(page);
const legalPage = (page) => ["terms", "privacy"].includes(page);

function loadPage(page) {
  if (authPage(page)) return import("./components/Auth");
  if (page === "account") return import("./components/AccountPrivacy");
  if (legalPage(page)) return import("./features/Legal");
  if (page === "letters" || page === "read")
    return import("./features/Letters");
  if (page === "create" || editorPages.includes(page))
    return import("./features/Compose");
}

const titles = {
  create: "Write a letter",
  letters: "My Letters",
  account: "Account",
  read: "You have a letter",
  extras: "Gifts & media",
  opening: "Opening style",
  write: "Write",
  style: "Personalize",
  preview: "Preview",
  login: "Sign in",
  register: "Create account",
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
  const [owner, setOwner] = useState(null);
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
  const pendingOccasion = useRef(null);
  const previousPath = useRef(null);
  const firstRequest = useRef(bootstrap);

  async function createLetter(kind, account, occasion, step = "write", draft) {
    const result = await api("new", {
      kind,
      account,
      occasion,
      draft,
      withSession: true,
    });
    const path = step + "/" + result.data.id;
    // Reuse this authenticated response only for the immediate navigation.
    // Refreshing, revisiting or switching accounts always reads from storage.
    firstRequest.current = { path, initial: { value: result } };
    go(path);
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
    let path = route();
    let [page, id] = path.split("/");
    if (page === "how") {
      history.replaceState(null, "", location.pathname + location.search);
      window.scrollTo(0, 0);
      path = "";
      page = "";
      id = undefined;
    }
    if (!(await leaveDraft())) {
      history.replaceState(null, "", "#" + current.current.path);
      return;
    }
    if (request !== generation.current) return;
    const prevPath = current.current.path;
    const prevPage = prevPath.split("/")[0];
    if (
      page === "account" &&
      prevPage !== "account" &&
      !authPage(prevPage) &&
      !current.current.loading
    ) {
      previousPath.current = prevPath;
    }
    setView({ path, loading: true });
    try {
      // Start the page code and its data together. Protected reads already
      // validate the session, so they can return the header identity too.
      const first = firstRequest.current;
      firstRequest.current = null;
      const [result, components] = await Promise.all([
        first?.path === path ? first.initial : loadData(path),
        loadPage(page),
      ]);
      if (request !== generation.current) return;
      if (result.error) throw result.error;
      const { owner: user, data } = result.value || result;
      setOwner(user);
      if (authPage(page)) {
        if (user) return go("create");
      } else if (page && page !== "read" && !legalPage(page)) {
        if (!user) return go(page === "create" ? "login" : "login/" + path);
        if (page === "create") {
          /* Ready to write immediately before persisting a draft */
        } else if (page === "occasion") {
          return go(id ? "write/" + id : "create");
        } else if (editorPages.includes(page)) {
          if (data.status !== "draft" && page !== "preview")
            return go("preview/" + id);
          if (
            page !== "write" &&
            data.status === "draft" &&
            Boolean(unfinished(data))
          )
            return go("write/" + id);
        } else if (page !== "letters" && page !== "account") return go("");
      }
      setView({ path, data, components, loading: false });
    } catch (error) {
      if (request !== generation.current) return;
      if (
        error.status === 401 &&
        (page === "letters" || page === "account" || editorPages.includes(page))
      ) {
        setOwner(null);
        return go("login/" + path);
      }
      setView({ path, error, loading: false });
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
    async function checkOwner() {
      if (document.visibilityState !== "visible" || route() !== path) return;
      try {
        const result = await api("session");
        if (result.owner !== owner && path === route()) {
          discardUnsaved();
          navigate();
        }
      } catch {
        /* Keep an offline draft available for retry. */
      }
    }
    document.addEventListener("visibilitychange", checkOwner);
    return () => document.removeEventListener("visibilitychange", checkOwner);
  }, [view, owner]);
  function signOut() {
    run(async () => {
      if (!(await leaveDraft())) return;
      await api("logout");
      previousPath.current = null;
      setOwner(null);
      toast.success("Signed out.");
      if (route()) go("");
      else navigate();
    });
  }
  function leaveAccount() {
    const target = previousPath.current;
    previousPath.current = null;
    if (target !== null) go(target);
    else go("letters");
  }
  async function start(kind, occasion = null) {
    if (owner) {
      try {
        return await createLetter(kind, owner, occasion);
      } catch (error) {
        // The session may have ended while the landing page was open.
        if (error.status !== 401) throw error;
        setOwner(null);
      }
    }
    pendingOccasion.current = occasion;
    go("login/" + kind);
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
    if (loading || (page === "account" && !owner)) return <Loading />;
    if (legalPage(page)) return <view.components.LegalPage doc={page} />;
    if (authPage(page)) {
      const target = path.slice(page.length + 1) || "create";
      return (
        <view.components.Auth
          register={page === "register"}
          target={target}
          complete={async (account) => {
            const occasion = pendingOccasion.current;
            pendingOccasion.current = null;
            if (["someone", "self"].includes(target))
              await createLetter(target, account, occasion);
            else go(target);
            setOwner(account);
          }}
        />
      );
    }
    if (page === "create")
      return (
        <view.components.CreateLetter
          onStart={(draft, step) =>
            createLetter(
              draft.kind,
              owner,
              draft.occasion,
              step,
              draftContent(draft),
            )
          }
        />
      );
    if (page === "read")
      return <view.components.Receiver token={id} design={data} />;
    if (page === "account")
      return (
        <view.components.AccountPrivacy
          owner={owner}
          initial={data}
          onBack={leaveAccount}
          signOut={signOut}
          signingOut={busy}
          onDeleted={() => {
            discardUnsaved();
            previousPath.current = null;
            setOwner(null);
            go("");
          }}
        />
      );
    if (page === "letters")
      return (
        <view.components.Collection
          initial={data}
          owner={owner}
          start={start}
        />
      );
    return <view.components.Compose initial={data} page={page} owner={owner} />;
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
      <Header key={"header-" + path} {...{ page, owner, signOut, busy }} />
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
