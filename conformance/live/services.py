#!/usr/bin/env python3
"""Runs the server against stand-ins for the services it depends on: a mail server, an S3 bucket that
checks signatures with botocore, and optionally a policy service.

usage: services.py SERVER ARTIFACT.json [POLICY_SERVICE]
The app needs the public functions `uploadUrl`, `photoUrl` and `fileUrl` of conformance/app.
"""
import base64, hashlib, http.server, json, os, re, socket, socketserver, subprocess, sys, tempfile, threading, time, urllib.error, urllib.parse, urllib.request
from email import message_from_string
from botocore.auth import S3SigV4Auth
from botocore.awsrequest import AWSRequest
from botocore.credentials import Credentials

server, artifact = sys.argv[1:3]
policy = sys.argv[3] if len(sys.argv) > 3 else None
KEY, SECRET = "test-key", "test-secret"
objects, mails, wrong = {}, [], []

def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok: wrong.append(what)

class Bucket(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def reply(self, status, body=b"", headers={}):
        self.send_response(status)
        for k, v in headers.items(): self.send_header(k, v)
        if "Content-Length" not in headers: self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD": self.wfile.write(body)
    def signed(self, body):
        given = self.headers.get("authorization", "")
        names = re.search("SignedHeaders=([^,]*)", given).group(1).split(";")
        if self.headers["x-amz-content-sha256"] != hashlib.sha256(body).hexdigest(): return False
        url = "http://" + self.headers["host"] + self.path
        r = AWSRequest(method=self.command, url=url, headers={n: self.headers[n] for n in names if n != "host"})
        a = S3SigV4Auth(Credentials(KEY, SECRET), "s3", "auto")
        r.context["timestamp"] = self.headers["x-amz-date"]
        text = a.string_to_sign(r, a.canonical_request(r))
        return given.endswith("Signature=" + a.signature(text, r))
    def serve(self):
        body = self.rfile.read(int(self.headers.get("content-length") or 0))
        if not self.signed(body):
            wrong.append("bad signature on %s %s" % (self.command, self.path))
            return self.reply(403)
        path, _, query = self.path.partition("?")
        key = urllib.parse.unquote(path)[len("/files"):].lstrip("/")
        q = dict(urllib.parse.parse_qsl(query))
        if self.command == "PUT": objects[key] = body; return self.reply(200)
        if self.command == "DELETE": objects.pop(key, None); return self.reply(204)
        if q.get("list-type"):
            # One entry a page, so that paging gets used.
            found = sorted(k for k in objects if k.startswith(q["prefix"]))
            tag = "Contents"
            if q.get("delimiter"): found = sorted({q["prefix"] + k[len(q["prefix"]):].split("/")[0] + "/" for k in found}); tag = "CommonPrefixes"
            at = int(q.get("continuation-token", "0/+=").split("/")[0])
            xml = "<ListBucketResult>"
            for k in found[at:at + 1]: xml += "<Contents><Key>%s</Key><Size>%d</Size></Contents>" % (k, len(objects[k])) if tag == "Contents" else "<CommonPrefixes><Prefix>%s</Prefix></CommonPrefixes>" % k
            if at + 1 < len(found): xml += "<NextContinuationToken>%d/+=</NextContinuationToken>" % (at + 1)
            return self.reply(200, (xml + "</ListBucketResult>").encode())
        if key not in objects: return self.reply(404)
        data = objects[key]
        if self.command == "HEAD": return self.reply(200, headers={"Content-Length": str(len(data))})
        m = re.match(r"bytes=(\d+)-(\d+)", self.headers.get("range", ""))
        if m: return self.reply(206, data[int(m[1]):int(m[2]) + 1])
        self.reply(200, data)
    do_GET = do_PUT = do_HEAD = do_DELETE = serve

class Mail(socketserver.StreamRequestHandler):
    def handle(self):
        say = lambda s: self.wfile.write(s.encode() + b"\r\n")
        say("220-hello"); say("220 ready")
        m = {"to": []}
        while line := self.rfile.readline().decode().rstrip("\r\n"):
            if line.startswith("EHLO"): say("250-here"); say("250-AUTH LOGIN PLAIN"); say("250 SIZE 1000000")
            elif line.startswith("AUTH PLAIN"): m["auth"] = base64.b64decode(line[11:]); say("235 fine")
            elif line.startswith("MAIL FROM"): m["from"] = line; say("250 ok")
            elif line.startswith("RCPT TO"): m["to"].append(line[8:]); say("250 ok")
            elif line == "DATA":
                say("354 go on"); text = ""
                while (l := self.rfile.readline().decode()) != ".\r\n": text += l
                m["text"] = text; mails.append(m); say("250 taken")
            elif line == "QUIT": say("221 bye"); return
            else: say("500 what")

def listen(cls, handler):
    cls.daemon_threads = cls.allow_reuse_address = True
    s = cls(("127.0.0.1", 0), handler); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]

def free_port():
    with socket.socket() as s: s.bind(("127.0.0.1", 0)); return s.getsockname()[1]

def call(method, url, body=None, headers={}):
    data = body if isinstance(body, bytes) or body is None else json.dumps(body).encode()
    h = {"content-type": "application/json", **headers}
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data, h, method=method), timeout=20) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()

with tempfile.TemporaryDirectory() as tmp:
    env = {**os.environ, "PBVEX_SMTP_HOST": "127.0.0.1", "PBVEX_SMTP_PORT": str(listen(socketserver.ThreadingTCPServer, Mail)), "PBVEX_SMTP_USERNAME": "me", "PBVEX_SMTP_PASSWORD": "pä55",
        "PBVEX_SMTP_SENDER_NAME": "Büro", "PBVEX_SMTP_SENDER_ADDRESS": "app@example.com",
        "PBVEX_HOST_STORAGE_S3_ENABLED": "true", "PBVEX_HOST_STORAGE_S3_BUCKET": "files", "PBVEX_HOST_STORAGE_S3_REGION": "auto", "PBVEX_HOST_STORAGE_S3_ENDPOINT": "http://127.0.0.1:%d" % listen(http.server.ThreadingHTTPServer, Bucket),
        "PBVEX_HOST_STORAGE_S3_ACCESS_KEY": KEY, "PBVEX_HOST_STORAGE_S3_SECRET": SECRET, "PBVEX_HOST_STORAGE_S3_FORCE_PATH_STYLE": "true"}
    port = free_port(); url = "http://127.0.0.1:%d" % port; data = tmp + "/data"
    subprocess.run([server, "superuser", "create", "root@example.com", "password1234", "--dir", data], check=True, stdout=subprocess.DEVNULL)
    args = [server, "serve", "--http", "127.0.0.1:%d" % port, "--dir", data, "--publicDir", tmp + "/none"]
    helpers = []
    log = open(tmp + "/policy.log", "w+")
    if policy:
        os.mkdir(tmp + "/p", 0o700)
        args += ["--hostingEnabled", "--hostingSocket", tmp + "/p/s"]
        # Starting without the service must fail.
        r = subprocess.run(args, env=env, capture_output=True, text=True, timeout=20)
        check(r.returncode != 0, "refuses to start without its policy service")
        helpers.append(subprocess.Popen([policy, "-socket", tmp + "/p/s", "-quotaBytes", "3000"], stdout=log, stderr=log))
        time.sleep(0.5)
    errors = open(tmp + "/log", "w+")
    p = subprocess.Popen(args, env=env, stderr=errors)
    helpers.append(p)
    try:
        for _ in range(100):
            try:
                if call("GET", url + "/api/health")[0] == 200: break
            except OSError: time.sleep(0.05)
        status, body = call("POST", url + "/api/collections/_superusers/auth-with-password", {"identity": "root@example.com", "password": "password1234"})
        admin = {"authorization": "Bearer " + json.loads(body)["token"]}
        app = json.load(open(artifact)); m = app["manifest"]
        status, body = call("POST", url + "/api/pbvex/deployments", app, admin)
        check(status == 201, "deploys (%d %s)" % (status, body[:200].decode()))
        status, body = call("POST", url + "/api/pbvex/deployments/%s/activate" % json.loads(body).get("deploymentId"), {"atomic": True}, admin)
        check(status == 200, "activates (%d %s)" % (status, body[:200].decode()))
        # Mail about an account.
        person = {"email": "ann@example.com", "password": "password1", "passwordConfirm": "password1", "name": "Ann"}
        check(call("POST", url + "/api/collections/users/records", person)[0] == 200, "signs up")
        check(call("POST", url + "/api/collections/users/request-password-reset", {"email": "ann@example.com"})[0] == 204, "asks for a password reset")
        for _ in range(100):
            if mails: break
            time.sleep(0.05)
        check(len(mails) == 1, "sends one email")
        if mails:
            mail = message_from_string(mails[0]["text"])
            check(mails[0]["auth"] == "\0me\0pä55".encode(), "signs in to the mail server")
            check(mails[0]["to"] == ["<ann@example.com>"] and mails[0]["from"] == "MAIL FROM:<app@example.com>", "addresses the email")
            from email.header import decode_header, make_header
            check(str(make_header(decode_header(mail["From"]))) == "Büro <app@example.com>", "names the sender")
            parts = [x for x in mail.walk() if not x.is_multipart()]
            check(all(x.get_payload(decode=True).decode() for x in parts) and len(max(mails[0]["text"].split("\r\n"), key=len)) <= 998, "sends a readable body")
        # Files.
        token = json.loads(call("POST", url + "/api/collections/users/auth-with-password", {"identity": "ann@example.com", "password": "password1"})[1])["token"]
        user = {"authorization": "Bearer " + token}
        names = {f["exportName"]: f["name"] for f in m["functions"]}
        name = names["uploadUrl"]
        def link(name=name):
            status, body = call("POST", url + "/api/pbvex/call", {"name": name, "args": {}}, user)
            if status != 200: check(False, "gives an upload link (%d %s)" % (status, body[:200].decode()))
            return url + urllib.parse.urlparse(json.loads(body)["result"]).path
        import zlib, struct
        def png(w):
            chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
            return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, w, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(b"".join(b"\0" + os.urandom(w * 3) for _ in range(w)))) + chunk(b"IEND", b"")
        small, large = png(20), png(30)
        status, body = call("POST", link(), small, {"content-type": "image/png", "x-file-name": "a.png"})
        check(status in (200, 201), "stores an upload (%d %s)" % (status, body[:200].decode()))
        first = json.loads(body).get("storageId")
        kept = lambda: [v for k, v in objects.items() if k != "storage/.pbvex-server"]
        check(kept() == [small], "keeps the bytes in the bucket")
        if policy:
            status, body = call("POST", link(), large, {"content-type": "image/png"})
            check(status >= 400 and len(kept()) == 1, "refuses an upload over the quota (%d %s)" % (status, body[:200].decode()))
        else:
            status, body = call("POST", link(names["photoUrl"]), large, {"content-type": "image/png"})
            check(status in (200, 201), "stores a photo (%d %s)" % (status, body[:200].decode()))
            photo = json.loads(body).get("storageId")
            status, body = call("POST", url + "/api/pbvex/call", {"name": names["fileUrl"], "args": {"id": photo, "mode": "capability"}}, user)
            at = json.loads(body).get("result") or ""
            at = url + at[at.index("/api/"):] if "/api/" in at else url
            status, body = call("GET", at + ("&" if "?" in at else "?") + "thumb=8x8")
            check(status == 200 and body[:4] == b"\x89PNG" and struct.unpack(">II", body[16:24]) == (8, 8), "makes a smaller photo (%d %s)" % (status, body[:40]))
            # What isn't an image, or only looks like one.
            refused = 0
            for n in range(24):
                bad = bytearray(large); k = 8 + (n * 37) % (len(bad) - 8)
                bad = bytes(bad[:k]) if n % 2 else bytes(bad[:k]) + os.urandom(40) + bytes(bad[k + 40:])
                status, body = call("POST", link(names["photoUrl"]), bad, {"content-type": "image/png"})
                refused += 400 <= status < 500
            check(refused == 24, "refuses damaged photos (%d of 24)" % refused)
            check(call("GET", url + "/api/health")[0] == 200, "goes on after damaged photos")
        # A mutation only marks a file; its bytes and its share of the quota go soon after.
        before = len(kept())
        status, body = call("POST", url + "/api/pbvex/call", {"name": names["fileGone"], "args": {"id": first}}, user)
        for _ in range(100):
            if small not in kept(): break
            time.sleep(0.05)
        check(status == 200 and small not in kept() and len(kept()) == before - 1, "removes a deleted file from the bucket (%d)" % status)
        if policy:
            for _ in range(60):
                status, body = call("POST", link(), small, {"content-type": "image/png"})
                if status in (200, 201): break
                time.sleep(0.05)
            check(status in (200, 201), "gives the room of a deleted file back (%d %s)" % (status, body[:200].decode()))
        check(p.poll() is None, "is still running")
        if policy:
            helpers[0].terminate(); helpers[0].wait()
            status, body = call("POST", url + "/api/pbvex/call", {"name": name, "args": {}}, user)
            check(status >= 400, "runs nothing without its policy service (%d)" % status)
    finally:
        for h in reversed(helpers): h.terminate(); h.wait(10)
        errors.seek(0); text = errors.read()
        if wrong: print(text[-4000:])
        log.seek(0); print(log.read()[-600:])
print("%d wrong" % len(wrong), wrong)
sys.exit(1 if wrong else 0)
