#!/usr/bin/env python3
"""Owner-run, staging-only bootstrap for explicitly named administrators.

Run in an authenticated Google Cloud Shell. No service-account keys are read,
written, requested or printed. The Cloudflare allowlist is a separate gate.
"""

import argparse
import json
import re
import subprocess
import urllib.error
import urllib.request
from datetime import datetime, timezone

PROJECT = "elesfit-90-staging"
QA_USERNAME = "qa-admin-staging-dec02"
OWNER_USERNAME = "elesfit"
AUTH = "https://identitytoolkit.googleapis.com/v1/accounts:"
DOCUMENTS = f"projects/{PROJECT}/databases/(default)/documents"
FIRESTORE = f"https://firestore.googleapis.com/v1/{DOCUMENTS}"


def gcloud(*args):
    return subprocess.check_output(["gcloud", *args], text=True).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--owner-account", action="store_true", help="Select the owner's verified ELESFIT staging account instead of the dedicated QA identity")
    parser.add_argument("--apply", action="store_true", help="Explicitly grant the two staging-only gates")
    args = parser.parse_args()
    username = OWNER_USERNAME if args.owner_account else QA_USERNAME
    if gcloud("config", "get-value", "project", "--quiet") != PROJECT:
        raise SystemExit(f"Select {PROJECT} in Cloud Shell before running this script.")
    token = gcloud("auth", "print-access-token", "--quiet")

    def request(url, body=None, absent_ok=False):
        data = None if body is None else json.dumps(body).encode()
        # User OAuth credentials require an explicit quota project for Identity Toolkit.
        req = urllib.request.Request(url, data=data, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json", "X-Goog-User-Project": PROJECT})
        try:
            with urllib.request.urlopen(req, timeout=20) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if absent_ok and error.code == 404:
                return None
            raise SystemExit(f"Google API returned HTTP {error.code}; stop and review the staging console.") from None

    index = request(f"{FIRESTORE}/usernames/{username}")
    uid = index.get("fields", {}).get("uid", {}).get("stringValue", "")
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", uid):
        raise SystemExit("Invalid QA administrator UID; no changes made.")
    private = request(f"{FIRESTORE}/privateAccounts/{uid}")
    fields = private.get("fields", {})
    email = fields.get("email", {}).get("stringValue", "")
    if fields.get("usernameLower", {}).get("stringValue") != username or not email:
        raise SystemExit("QA account index mismatch; no changes made.")
    expected = input(f"Enter the verified email of {username} (not your password): ").strip().lower()
    if expected != email.lower():
        raise SystemExit("QA email mismatch; no changes made.")
    user = request(AUTH + "lookup", {"targetProjectId": PROJECT, "localId": [uid]}).get("users", [])
    if len(user) != 1 or user[0].get("localId") != uid or user[0].get("email", "").lower() != expected or user[0].get("emailVerified") is not True or user[0].get("disabled") is True:
        raise SystemExit("QA identity is not verified and active; no changes made.")
    claims = json.loads(user[0].get("customAttributes") or "{}")
    if not isinstance(claims, dict) or claims.get("admin", False) not in (False, True):
        raise SystemExit("Unexpected custom claims; no changes made.")
    profile = request(f"{FIRESTORE}/participants/{uid}")
    if profile.get("fields", {}).get("accountStatus", {}).get("stringValue") != "active":
        raise SystemExit("QA profile is not active; no changes made.")
    registry = request(f"{FIRESTORE}/adminAccess/{uid}", absent_ok=True)
    if registry is not None and registry.get("fields", {}).get("enabled", {}).get("booleanValue") is not True:
        raise SystemExit("An existing disabled admin registry must be reviewed manually; no changes made.")
    if not args.apply:
        print(f"PRECHECK OK: verified, active {username} identity in staging. No changes made.")
        return
    if input(f"Type {PROJECT} to confirm the admin grant for {username}: ").strip() != PROJECT:
        raise SystemExit("Cancelled; no changes made.")
    if claims.get("admin") is not True:
        request(AUTH + "update", {"targetProjectId": PROJECT, "localId": uid, "customAttributes": json.dumps({**claims, "admin": True}, separators=(",", ":"))})
    if registry is None:
        request(FIRESTORE + ":commit", {"writes": [{"update": {"name": f"{DOCUMENTS}/adminAccess/{uid}", "fields": {"enabled": {"booleanValue": True}, "createdAt": {"timestampValue": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")}, "purpose": {"stringValue": "owner-staging-bootstrap" if args.owner_account else "qa-staging-bootstrap"}}}, "currentDocument": {"exists": False}}]})
    print("STAGING ADMIN BOOTSTRAP OK. Cloudflare allowlist must still be configured separately.")
    if args.owner_account:
        print(f"Staging UID (not a password): {uid}")


if __name__ == "__main__":
    main()
