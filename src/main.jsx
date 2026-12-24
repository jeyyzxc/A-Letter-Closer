import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/caveat/latin-500.css";
import "./styles/base.css";
import "./styles/landing.css";
import "./styles/workspace.css";
import "./styles/studio.css";
import { selectOccasion } from "../shared/catalog.mjs";
import { Home } from "./features/Home";
import { Compose } from "./features/Compose";
import { Collection, Receiver, Unavailable } from "./features/Letters";
import { Alert, Auth, Header, Loading, useAction } from "./components/ui";
import { api, go, flush, hasUnsaved, discardUnsaved } from "./api/client";

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash === "#how") {
  history.replaceState(null, "", location.pathname + location.search);
}
window.scrollTo(0, 0);

const route = () => location.hash.slice(1);
const authPage = (page) => ["register", "login"].includes(page);
const titles = {
  letters: "My Letters",
  read: "You have a letter",
  occasion: "Occasion",
  extras: "Gifts & media",
  opening: "Opening style",
  write: "Write",
  style: "Personalize",
  preview: "Preview",
  login: "Sign in",
  register: "Create account",
};

async function createLetter(kind, account, occasion) {
  const { id } = await api("new", { kind, account });
  if (occasion && occasion !== "No occasion") {
    const draft = await api("get", { id });
    await api("save", { ...draft, ...selectOccasion(draft, occasion) });
  }
  go("occasion/" + id);
}

function App() {
  const [view, setView] = useState({ path: route(), loading: true });
  const [owner, setOwner] = useState(null);
  const { busy, run, error } = useAction();
  const { path, loading, data } = view;
  const [page, id] = path.split("/");
  const home = !page;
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
      else if (authPage(page)) {
        if (user) return go("letters");
      } else if (page) {
        if (!user) return go("login/" + path);
        if (page === "letters") data = await api("list");
        else if (
          [
            "occasion",
            "write",
            "style",
            "extras",
            "opening",
            "preview",
          ].includes(page)
        ) {
          data = await api("get", { id });
          if (request !== generation.current) return;
          if (data.status !== "draft" && page !== "preview")
            return go("preview/" + id);
          if (
            !["occasion", "write"].includes(page) &&
            data.status === "draft" &&
            (!data.message.trim() || !data.to.trim())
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
      if (route()) go("");
      else navigate();
    });
  }
  const start = (kind, occasion = null) => {
    pendingOccasion.current = occasion;
    return owner ? createLetter(kind, owner, occasion) : go("register/" + kind);
  };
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
        />
      );
    if (loading) return <Loading />;
    if (authPage(page)) {
      const target = path.slice(page.length + 1) || "letters";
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
        {!home && <Alert error={error} />}
        {content()}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
