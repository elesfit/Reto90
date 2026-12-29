import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registrationErrors, authErrorMessage } from "../auth-client.js";
import { validateRegistrationInput, CURRENT_LEGAL_VERSION } from "../../backend/lib/account-policy.js";

const ok = { username: "ana.perez", email: "ana@example.com", password: "Clave-ficticia", confirm: "Clave-ficticia", legalAccepted: true };
const serverAccepts = input => { try { validateRegistrationInput({ ...input, legalVersion: CURRENT_LEGAL_VERSION }); return true; } catch { return false; } };

test("cada error de registro se explica en su campo", () => {
  assert.deepEqual(registrationErrors(ok), {});
  for (const [change, field, text] of [
    [{ username: "Ana Perez" }, "username", /espacios/], [{ username: "muñoz" }, "username", /ñ/],
    [{ username: "ana@example.com" }, "username", /no tu correo/], [{ username: "an" }, "username", /entre 3 y 24/],
    [{ username: ".ana" }, "username", /empezar/], [{ email: "ana@gmail" }, "email", /Revisá el correo/],
    [{ password: "1234567", confirm: "1234567" }, "password", /al menos 8/],
    [{ confirm: "otra" }, "confirm", /no coinciden/], [{ legalAccepted: false }, "legalAccepted", /aceptar/],
  ]) {
    const errors = registrationErrors({ ...ok, ...change });
    assert.deepEqual(Object.keys(errors), [field]); assert.match(errors[field], text);
  }
});

test("el formulario y el servidor aceptan y rechazan los mismos datos", () => {
  for (const change of [{}, { username: "ANA" }, { username: " ana " }, { username: "a_b-c.1" }, { username: "-ana" }, { username: "a".repeat(25) },
    { username: "josé" }, { username: "a b c" }, { email: "x@y" }, { email: "a b@c.com" }, { password: "corta", confirm: "corta" }]) {
    const input = { ...ok, ...change };
    assert.equal(Object.keys(registrationErrors(input)).length === 0, serverAccepts(input), JSON.stringify(change));
  }
});

test("los errores del servidor orientan sin confirmar si una cuenta existe", () => {
  assert.match(authErrorMessage("login", { status: 400 }), /o falta verificar tu correo/);
  assert.match(authErrorMessage("register", { status: 400 }), /usuario o ese correo/);
  assert.match(authErrorMessage("login", { status: 429 }), /demasiados intentos/);
  assert.match(authErrorMessage("recover", { status: 503 }), /no responde/);
  assert.match(authErrorMessage("login", new TypeError("Failed to fetch")), /conexión/);
});

test("usuario y correo se muestran como texto, nunca como HTML", async () => {
  const entry = await readFile(new URL("../auth-entry.js", import.meta.url), "utf8");
  assert.match(entry, /#created-email"\)\.textContent = email/);
  assert.match(entry, /#created-username"\)\.textContent = username/);
});
