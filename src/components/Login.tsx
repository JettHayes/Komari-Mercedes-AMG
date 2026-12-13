"use client";

import * as React from "react";
import { LogIn, ShieldCheck } from "lucide-react";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from "@/components/liquid-glass/glass-dialog";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { useTranslation } from "react-i18next";
import { AccountProvider, useAccount } from "@/contexts/AccountContext";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { useMounted } from "@/hooks/useMounted";

type LoginDialogProps = {
  trigger?: React.ReactNode | string;
  autoOpen?: boolean;
  showSettings?: boolean;
  info?: string | React.ReactNode;
  onLoginSuccess?: () => void;
};

const startOAuthLogin = () => {
  window.location.assign("/api/oauth");
};

const LoginDialogContent = ({
  trigger,
  autoOpen = false,
  showSettings = true,
  info,
  onLoginSuccess,
}: LoginDialogProps) => {
  const { account, loading, error, refresh } = useAccount();
  const {
    publicInfo,
    isLoading: publicInfoLoading,
    error: publicInfoError,
  } = usePublicInfo();
  const { t } = useTranslation();
  const mounted = useMounted();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [twoFac, setTwoFac] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [require2FA, setRequire2FA] = React.useState(false);
  const [open, setOpen] = React.useState(autoOpen);
  const oauthRedirectStarted = React.useRef(false);

  const publicInfoReady = publicInfo !== null;
  const passwordLoginEnabled = publicInfoReady
    ? !publicInfo.disable_password_login
    : false;
  const oauthEnabled = publicInfoReady && publicInfo.oauth_enable;
  const onlyOAuthLogin = oauthEnabled && !passwordLoginEnabled;
  const isFormValid =
    passwordLoginEnabled &&
    username.trim() !== "" &&
    password.trim() !== "";
  const shouldAutoRedirectToOAuth = Boolean(
    autoOpen &&
      !loading &&
      !error &&
      !publicInfoLoading &&
      !publicInfoError &&
      onlyOAuthLogin &&
      account?.logged_in === false
  );

  React.useEffect(() => {
    if (autoOpen && !onlyOAuthLogin) {
      setOpen(true);
    }
  }, [autoOpen, onlyOAuthLogin]);

  React.useEffect(() => {
    if (!shouldAutoRedirectToOAuth || oauthRedirectStarted.current) {
      return;
    }
    oauthRedirectStarted.current = true;
    startOAuthLogin();
  }, [shouldAutoRedirectToOAuth]);

  const handleLogin = async () => {
    if (!isFormValid) {
      setErrorMsg(t("login.required", { defaultValue: "Username and password are required." }));
      return;
    }

    setErrorMsg("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
          ...(twoFac && !account?.["2fa_enabled"] ? { "2fa_code": twoFac } : {}),
        }),
      });
      const data = await res.json();
      if (res.status === 200) {
        refresh();
        if (typeof onLoginSuccess === "function") {
          onLoginSuccess();
          return;
        }
        window.open("/admin", "_self");
      } else {
        if (data.message === "2FA code is required") {
          setRequire2FA(true);
          return;
        }
        setErrorMsg(data.message || t("login.failed", { defaultValue: "Login failed." }));
      }
    } catch (err) {
      setErrorMsg(t("login.network_error", { defaultValue: "Network error." }));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const authStateLoading =
    loading || publicInfoLoading || (!publicInfoReady && !publicInfoError);

  if (authStateLoading || shouldAutoRedirectToOAuth) {
    return (
      <GlassButton size="md" disabled className="px-4">
        {mounted ? t("loading") : "Loading..."}
      </GlassButton>
    );
  }

  if (error || publicInfoError || !account || !publicInfoReady) {
    return (
      <GlassButton
        size="md"
        tint={0.35}
        className="w-10 !px-0 sm:w-auto sm:!px-4"
        disabled
        aria-label={t("login.title")}
      >
        <LogIn className="size-4" />
        <span className="hidden sm:inline">{t("login.title")}</span>
      </GlassButton>
    );
  }

  if (account.logged_in) {
    if (!showSettings) return null;
    return (
      <GlassButton
        asChild
        size="md"
        material="tinted"
        className="w-10 !px-0 sm:w-auto sm:!px-4 bg-[var(--amg-petronas)] text-white"
      >
        <a href="/admin" target="_blank" rel="noopener noreferrer" aria-label={t("settings.title")}>
          <ShieldCheck className="size-4" />
          <span className="hidden sm:inline">{t("settings.title")}</span>
        </a>
      </GlassButton>
    );
  }

  if (onlyOAuthLogin && !autoOpen) {
    return (
      <GlassButton
        size="md"
        material="tinted"
        className="bg-[var(--amg-petronas)] text-white px-4"
        onClick={startOAuthLogin}
      >
        {typeof trigger === "string" ? trigger : t("login.title")}
      </GlassButton>
    );
  }

  const inputClass =
    "h-11 w-full rounded-full bg-current/[0.07] px-4 text-sm outline-none placeholder:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amg-teal)]";

  return (
    <GlassDialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <GlassDialogTrigger asChild>{trigger}</GlassDialogTrigger>
      ) : (
        <GlassDialogTrigger
          size="md"
          material="tinted"
          aria-label={t("login.title")}
          className="w-10 !px-0 sm:w-auto sm:!px-4 bg-[var(--amg-petronas)] text-white"
        >
          <LogIn className="size-4" />
          <span className="hidden sm:inline">{t("login.title")}</span>
        </GlassDialogTrigger>
      )}

      <GlassDialogContent>
        <GlassDialogTitle>{t("login.title")}</GlassDialogTitle>
        <GlassDialogDescription>
          {info ? `${t("login.desc")} ${String(info)}` : t("login.desc")}
        </GlassDialogDescription>

        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (isFormValid && !isLoading) {
              void handleLogin();
            }
          }}
        >
          {passwordLoginEnabled ? (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="px-1 text-xs font-medium opacity-70">{t("login.username")}</span>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  autoComplete="username"
                  disabled={isLoading}
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="px-1 text-xs font-medium opacity-70">{t("login.password")}</span>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="current-password"
                  placeholder={t("login.password_placeholder")}
                  disabled={isLoading}
                  className={inputClass}
                />
              </label>

              {require2FA ? (
                <label className="flex flex-col gap-1.5">
                  <span className="px-1 text-xs font-medium opacity-70">
                    {t("login.two_factor")}
                  </span>
                  <input
                    value={twoFac}
                    onChange={(e) => setTwoFac(e.target.value)}
                    type="text"
                    inputMode="numeric"
                    placeholder="000000"
                    disabled={isLoading}
                    className={inputClass}
                  />
                </label>
              ) : null}

              {errorMsg ? (
                <p className="px-1 text-xs font-medium text-[var(--amg-crit)]">{errorMsg}</p>
              ) : null}
            </>
          ) : null}

          {oauthEnabled ? (
            <button
              type="button"
              onClick={startOAuthLogin}
              disabled={isLoading}
              className="h-11 w-full cursor-pointer rounded-full border border-current/15 bg-current/[0.05] text-sm font-medium transition-colors hover:bg-current/[0.1]"
            >
              {t("login.login_with", {
                provider:
                  publicInfo.oauth_provider === "generic"
                    ? "OAuth"
                    : publicInfo.oauth_provider
                      ? publicInfo.oauth_provider.charAt(0).toUpperCase() +
                        publicInfo.oauth_provider.slice(1)
                      : "",
              })}
            </button>
          ) : null}

          <GlassDialogFooter>
            <GlassDialogClose>{t("common.cancel")}</GlassDialogClose>
            {passwordLoginEnabled ? (
              <button
                type="submit"
                disabled={isLoading || !isFormValid}
                className="flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full bg-[var(--amg-petronas)] px-5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isLoading ? t("login.logging_in", { defaultValue: "Logging in..." }) : t("login.title")}
              </button>
            ) : null}
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
};

const LoginDialog = (props: LoginDialogProps) => {
  return (
    <AccountProvider>
      <LoginDialogContent {...props} />
    </AccountProvider>
  );
};

export default LoginDialog;
