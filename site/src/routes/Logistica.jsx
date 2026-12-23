import { useState } from "react";
import PageHead from "../components/PageHead.jsx";
import GameFrame from "../components/GameFrame.jsx";
import { build } from "../base.js";

// SHA-256 of the password. This is a speed bump, not security: the check and
// the app behind it are both public files.
const HASH = "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4";
const KEY = "logistica_gate_ok";
const RELEASE = "https://github.com/suspiciousMans/Logistica-/releases/latest/download/";

async function sha256(text) {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function opened() {
    try {
        return sessionStorage.getItem(KEY) === "1";
    } catch {
        return false;
    }
}

export default function Logistica() {
    const [open, setOpen] = useState(opened);
    const [error, setError] = useState("");

    async function submit(e) {
        e.preventDefault();
        const input = e.currentTarget.elements.password;
        if ((await sha256(input.value)) !== HASH) {
            setError("That's not it. Try again.");
            input.select();
            return;
        }
        try {
            sessionStorage.setItem(KEY, "1");
        } catch {
            // storage blocked: you'll be asked again next time
        }
        setOpen(true);
    }

    return (
        <>
            <PageHead title="Logistica">
                A gate-level logic simulator for building microprocessors out of logic gates. Click to place gates and wires, and watch a fast Rust
                engine run them.
            </PageHead>
            <section className="wrap">
                {open ? (
                    <GameFrame src={build("/logistica/index.html")} title="Logistica" autoStart note="Needs a mouse.">
                        <a className="btn btn-outline btn-sm" href={RELEASE + "logistica-windows-x86_64.exe"}>Windows</a>
                        <a className="btn btn-outline btn-sm" href={RELEASE + "logistica-linux-x86_64"}>Linux</a>
                    </GameFrame>
                ) : (
                    <form className="gate" onSubmit={submit} autoComplete="off">
                        <label htmlFor="password">This one is locked. What's the password?</label>
                        <div>
                            <input id="password" name="password" type="password" aria-describedby="gate-error" aria-invalid={!!error} />
                            <button type="submit" className="btn btn-primary">Unlock</button>
                        </div>
                        <p id="gate-error" role="alert">{error}</p>
                    </form>
                )}
            </section>
        </>
    );
}
