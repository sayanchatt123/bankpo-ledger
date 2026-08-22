import React, { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

export default function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone());
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalled(true);
      setShowHelp(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    const media = window.matchMedia?.("(display-mode: standalone)");
    const onDisplayModeChange = () => setInstalled(isStandalone());
    media?.addEventListener?.("change", onDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      media?.removeEventListener?.("change", onDisplayModeChange);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const result = await deferredPrompt.userChoice;
      if (result?.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }

    // iOS Safari does not expose beforeinstallprompt. Android/desktop Chrome
    // may also delay the event until the browser considers the app installable.
    setShowHelp((value) => !value);
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <button
        type="button"
        onClick={install}
        style={{
          width: "100%",
          border: "1px solid #3B4254",
          borderRadius: 12,
          background: "linear-gradient(135deg,#262B38,#20242F)",
          color: "#ECEDF2",
          padding: "11px 13px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          cursor: "pointer",
          fontWeight: 600,
          fontSize: 13,
        }}
      >
        <Download size={16} />
        Install Bank PO Ledger as an app
      </button>

      {showHelp && (
        <div
          style={{
            marginTop: 8,
            padding: 12,
            borderRadius: 12,
            border: "1px solid #2E3242",
            background: "#1B1E28",
            color: "#B8BDCA",
            fontSize: 11,
            lineHeight: 1.55,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <Smartphone size={15} color="#E3A53D" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ color: "#ECEDF2" }}>Android / Chrome:</strong> open the browser menu (⋮) and choose <strong style={{ color: "#ECEDF2" }}>Install app</strong> or <strong style={{ color: "#ECEDF2" }}>Add to Home screen</strong>.
                <br />
                <strong style={{ color: "#ECEDF2" }}>iPhone / Safari:</strong> Share → <strong style={{ color: "#ECEDF2" }}>Add to Home Screen</strong>.
                <br />
                <strong style={{ color: "#ECEDF2" }}>Desktop Chrome/Edge:</strong> use the install icon in the address bar, or the browser menu → <strong style={{ color: "#ECEDF2" }}>Install Bank PO Ledger</strong>.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label="Close install help"
              style={{ border: 0, background: "transparent", color: "#8B90A0", cursor: "pointer", padding: 0, height: 20 }}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
