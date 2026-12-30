import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/eb-garamond/latin-600.css";
import "@fontsource/libre-baskerville/latin-400.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/caveat/latin-500.css";
import "@fontsource/allura/latin-400.css";
import "@fontsource/alex-brush/latin-400.css";
import "@fontsource/sacramento/latin-400.css";
import "@fontsource/la-belle-aurore/latin-400.css";
import "@fontsource/marck-script/latin-400.css";
import "./styles/base.css";
import "./styles/landing.css";
import "./styles/workspace.css";
import "./styles/studio.css";
import { selectOccasion } from "../shared/catalog.mjs";
import {
  limits,
  sanitizeMultiLine,
  sanitizeSingleLine,
  unfinished,
} from "../shared/model.mjs";
import { Home } from "./features/Home";
import { Compose, CreateLetter } from "./features/Compose";
import { Collection, Receiver, Unavailable } from "./features/Letters";
import { LegalPage } from "./features/Legal";
import { Alert, Auth, Footer, Header, Loading, useAction } from "./components/ui";
import { ToastProvider, useToast } from "./components/Toast";
import { api, go, flush, hasUnsaved, discardUnsaved } from "./api/client";

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash === "#how") {
  history.replaceState(null, "", location.pathname + location.search);
}
window.scrollTo(0, 0);

const route = () => location.hash.slice(1);
const authPage = (page) => ["register", "login"].includes(page);
const legalPage = (page) => ["terms", "privacy"].includes(page);
const titles = {
  create: "Write a letter",
  letters: "My Letters",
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

async function createLetter(kind, account, occasion, step = "write") {
  const { id } = await api("new", { kind, account });
  if (occasion && occasion !== "No occasion") {
    const draft = await api("get", { id });
    await api("save", { ...draft, ...selectOccasion(draft, occasion) });
  }
  go(step + "/" + id);
}

async function saveNewLetter(draft, account, step = "style") {
  const { id } = await api("new", { kind: draft.kind, account });
  const fresh = await api("get", { id });
  const withStyle =
    draft.occasion && draft.occasion !== "No occasion"
      ? { ...fresh, ...selectOccasion(fresh, draft.occasion) }
      : fresh;
  await api("save", {
    ...withStyle,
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
  });
  go(step + "/" + id);
}

function App() {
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
    setView({ path, loading: true });
    try {
      const user = (await api("session")).owner;
      if (request !== generation.current) return;
      setOwner(user);
      let data;
      if (page === "read") data = await api("seal", { token: id });
      else if (legalPage(page)) {
        /* Accessible whether signed in or visiting */
      } else if (authPage(page)) {
        if (user) return go("create");
      } else if (page) {
        if (!user) return go(page === "create" ? "login" : "login/" + path);
        if (page === "create") {
          /* Ready to write immediately before persisting a draft */
        } else if (page === "occasion") {
          return go(id ? "write/" + id : "create");
        } else if (page === "letters") data = await api("list");
        else if (
          ["write", "style", "extras", "opening", "preview"].includes(page)
        ) {
          data = await api("get", { id });
          if (request !== generation.current) return;
          if (data.status !== "draft" && page !== "preview")
            return go("preview/" + id);
          if (
            page !== "write" &&
            data.status === "draft" &&
            Boolean(unfinished(data))
          )
            return go("write/" + id);
        } else return go("");
      }
      if (request === generation.current)
        setView({ path, data, loading: false });
    } catch (error) {
      if (request === generation.current)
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
      setOwner(null);
      toast.success("Signed out.");
      if (route()) go("");
      else navigate();
    });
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
    if (loading) return <Loading />;
    if (legalPage(page)) return <LegalPage doc={page} />;
    if (authPage(page)) {
      const target = path.slice(page.length + 1) || "create";
      return (
        <Auth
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
        <CreateLetter
          onStart={(draft, step) => saveNewLetter(draft, owner, step)}
        />
      );
    if (page === "read") return <Receiver token={id} design={data} />;
    if (page === "letters")
      return <Collection initial={data} owner={owner} start={start} />;
    return <Compose initial={data} page={page} />;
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
      <Header key={"header-" + path} {...{ owner, signOut, busy }} />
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
createRoot(document.getElementById("root")).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
