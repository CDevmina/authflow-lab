// authflow-lab front end. Plain JS, no build step. Every block checks that its elements exist,
// so one file serves all pages.
(function () {
    "use strict";
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var b64url = function (bytes) {
        var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
        return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    };
    var b64urlText = function (str) { return b64url(new TextEncoder().encode(str)); };

    // Highlight the current page in the nav
    var path = location.pathname.replace(/\/$/, "") || "/";
    $$(".nav nav a").forEach(function (a) { if (a.getAttribute("data-path") === path) a.classList.add("active"); });

    // Hover a legend chip to light up that part of a JWT
    $$(".legend").forEach(function (legend) {
        var target = document.getElementById(legend.getAttribute("data-for")) || legend.parentElement.querySelector(".jwt");
        if (!target) return;
        $$("li[data-part]", legend).forEach(function (li) {
            var on = function () { target.setAttribute("data-focus", li.getAttribute("data-part")); };
            var off = function () { target.removeAttribute("data-focus"); };
            li.addEventListener("mouseenter", on); li.addEventListener("mouseleave", off);
            li.addEventListener("focus", on); li.addEventListener("blur", off);
            li.tabIndex = 0;
        });
    });

    function prettyJson(obj) {
        return esc(JSON.stringify(obj, null, 2))
            .replace(/&quot;([^&]+)&quot;:/g, '<span class="k">"$1"</span>:')
            .replace(/: &quot;([^&]*)&quot;/g, ': <span class="s">"$1"</span>')
            .replace(/: (\d+|true|false)/g, ': <span class="n">$1</span>');
    }

    // Hero: type out an example JWT, part by part
    var sample = $("#sample-jwt");
    if (sample) {
        var now = Math.floor(Date.now() / 1000);
        var header = { alg: "RS256", kid: "MzE3...Nzg", typ: "JWT" };
        var payload = { iss: "https://api.asgardeo.io/t/demo/oauth2/token", sub: "a1f3c9e2", aud: "authflow-lab", nonce: "f9WkX2", iat: now, exp: now + 3600 };
        var parts = [["h", b64urlText(JSON.stringify(header))], ["p", b64urlText(JSON.stringify(payload))], ["s", "Qm9vdHN0cmFwX3NpZ25hdHVyZV9oZXJlX2lzX2Zha2U"]];
        $("#sample-header").innerHTML = prettyJson(header);
        $("#sample-payload").innerHTML = prettyJson(payload);
        var render = function (upto) {
            var html = "", left = upto;
            parts.forEach(function (p, i) {
                if (left <= 0) return;
                var piece = p[1].slice(0, left); left -= p[1].length;
                html += '<span class="part-' + p[0] + '">' + piece + "</span>";
                if (left > 0 && i < 2) { html += '<span class="dot">.</span>'; left -= 1; }
            });
            return html;
        };
        var total = parts.reduce(function (n, p) { return n + p[1].length + 1; }, -1);
        if (reduced) { sample.innerHTML = render(total); }
        else {
            var n = 0;
            var tick = function () {
                n = Math.min(total, n + 3);
                sample.innerHTML = render(n) + (n < total ? '<span class="caret"></span>' : "");
                if (n < total) setTimeout(tick, 18);
            };
            setTimeout(tick, 400);
        }
    }

    // Flow player: a sequence diagram you can step through
    var lanes = $("#lanes");
    if (lanes) {
        var X = [12.5, 37.5, 62.5, 87.5];
        // [from, to, label, title, body, code, why-label, why, colour, response?]
        var steps = [
            [0, 1, "GET /tokens", "You ask for a protected page",
                "You press Log in. The app finds no session for you, so it can't show any tokens yet.",
                "GET /tokens HTTP/1.1\nHost: authflow-lab...\n\n<- no session cookie", "Note", "Nothing secret has moved yet.", "var(--p)"],
            [1, 0, "302 to Asgardeo", "The app sends you to the provider",
                "Before redirecting, the app makes three random values and keeps them in your session: state, nonce and a PKCE code_verifier. Only a hash of the verifier goes into the URL.",
                "HTTP/1.1 302 Found\nLocation: https://api.asgardeo.io/t/.../oauth2/authorize\n  ?response_type=code\n  &client_id=...\n  &scope=openid profile email authflow:admin\n  &state=Kq3x...\n  &nonce=f9Wk...\n  &[[code_challenge=E9Melhoa...]]\n  &[[code_challenge_method=S256]]",
                "PKCE", "If someone steals the code later, it's useless without the verifier, and the verifier never leaves the server.", "var(--h)", true],
            [0, 2, "GET /authorize", "You sign in on Asgardeo's page",
                "The login form belongs to the provider and lives on its domain. authflow-lab never sees your password.",
                "GET /t/.../oauth2/authorize?response_type=code&...\nHost: api.asgardeo.io", "Why", "One place handles passwords, MFA and lockouts. Every app behind it gets that for free.", "var(--p)"],
            [2, 2, "check login", "The provider decides who you are and what you get",
                "Password, maybe a second factor. It also decides which scopes to grant. If your account doesn't have the admin role, authflow:admin is quietly dropped here.",
                "requested: openid profile email authflow:admin\n[[granted:   openid profile email]]", "Scopes", "Asking for a scope is not the same as getting it.", "var(--p)"],
            [2, 0, "302 ?code=...", "You come back with a one-time code",
                "The provider redirects to the app's callback with a short-lived authorization code and the same state value it was given.",
                "HTTP/1.1 302 Found\nLocation: https://authflow-lab.../login/oauth2/code/idp\n  ?[[code=7a1c...]]\n  &state=Kq3x...", "Note", "The code travels through the browser, so on its own it must be worthless. That's what PKCE is for.", "var(--p)", true],
            [0, 1, "GET callback?code", "The browser hands the code to the app",
                "The app compares state with the value in your session. If they differ, the login stops right there.",
                "GET /login/oauth2/code/idp?code=7a1c...&[[state=Kq3x...]]", "state", "Stops a forged callback from logging you into someone else's account (CSRF).", "var(--h)"],
            [1, 2, "POST /token", "The app swaps the code for tokens",
                "Server to server, not through your browser. The app sends the code, its client secret and the original code_verifier.",
                "POST /oauth2/token\nAuthorization: Basic <client id:secret>\n\ngrant_type=authorization_code\n&code=7a1c...\n&redirect_uri=.../login/oauth2/code/idp\n&[[code_verifier=dBjftJeZ4CVP...]]",
                "PKCE", "The provider hashes the verifier and compares it with the challenge from step 2. No match, no tokens.", "var(--h)"],
            [2, 1, "id_token + access_token", "Tokens come back",
                "The ID token says who you are. The access token says what you may do. The refresh token stays on the server and is never shown.",
                '{\n  "[[id_token]]": "eyJhbGciOiJSUzI1NiIs...",\n  "[[access_token]]": "eyJ4NXQiOiJNe...",\n  "refresh_token": "...",\n  "token_type": "Bearer",\n  "expires_in": 3600\n}',
                "Tokens", "Both are JWTs here: header, payload and signature, joined by dots.", "var(--s)", true],
            [1, 1, "verify id_token", "The app checks the ID token",
                "Signature against the provider's public keys from its JWKS endpoint, then issuer, audience, expiry and the nonce from step 2. Only then are you logged in.",
                "signature  RS256, kid MzE3...  ok\niss        api.asgardeo.io       ok\naud        authflow-lab          ok\nexp        in 59 min             ok\n[[nonce      f9Wk... == session    ok]]",
                "nonce", "Proves the ID token was minted for this login and not replayed from another one.", "var(--s)"],
            [1, 3, "Bearer eyJ...", "The app calls the API",
                "The API keeps no session and reads no cookies. It trusts one thing: the access token in the Authorization header.",
                "GET /api/admin/report\n[[Authorization: Bearer eyJ4NXQiOiJNe...]]", "Bearer", "Whoever holds the token can use it, which is why it's short-lived and stays off the browser here.", "var(--s)"],
            [3, 1, "200 or 403", "The API makes its own decision",
                "It checks the token's signature, issuer, audience and expiry by itself. A valid token with the authflow:admin scope gets 200. A valid token without it gets 403.",
                'HTTP/1.1 403 Forbidden\n[[WWW-Authenticate: Bearer error="insufficient_scope"]]', "403", "Being logged in and being allowed are two different checks.", "var(--h)", true]
        ];

        var packet = document.createElement("span");
        packet.className = "packet";
        steps.forEach(function (s, i) {
            var row = document.createElement("div");
            var self = s[0] === s[1];
            row.className = "msg" + (self ? " self" : s[1] > s[0] ? " r" : " l") + (s[9] ? " back" : "");
            row.style.setProperty("--c", s[8]);
            row.setAttribute("role", "button");
            row.setAttribute("aria-label", "Step " + (i + 1) + ": " + s[3]);
            row.tabIndex = 0;
            var html = '<span class="num">' + String(i + 1).padStart(2, "0") + "</span>";
            if (self) {
                html += '<span class="loop" style="left:' + X[s[0]] + '%"></span><span class="label" style="left:' + X[s[0]] + '%">' + esc(s[2]) + "</span>";
            } else {
                var a = Math.min(X[s[0]], X[s[1]]), b = Math.max(X[s[0]], X[s[1]]);
                html += '<span class="line" style="left:' + a + "%;width:" + (b - a) + '%"></span><span class="label" style="left:' + (a + b) / 2 + '%">' + esc(s[2]) + "</span>";
            }
            row.innerHTML = html;
            row.addEventListener("click", function () { stop(); go(i); });
            row.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); stop(); go(i); } });
            lanes.appendChild(row);
        });
        lanes.appendChild(packet);

        var rows = $$(".msg", lanes), actors = $$(".actor"), panel = $("#step-panel"), bar = $("#flow-bar"), playBtn = $("#flow-play");
        var cur = -1, timer = null, anim = null;

        var code = function (s) { return esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="hl">$1</span>'); };

        function go(i) {
            cur = (i + steps.length) % steps.length;
            var s = steps[cur];
            rows.forEach(function (r, j) { r.classList.toggle("cur", j === cur); r.classList.toggle("done", j < cur); });
            actors.forEach(function (a, j) { a.classList.toggle("on", j === s[0] || j === s[1]); });
            panel.style.setProperty("--c", s[8]);
            panel.innerHTML = '<div class="fade"><span class="count">Step ' + (cur + 1) + " of " + steps.length + "</span><h3>" + esc(s[3]) + "</h3><p>" + esc(s[4]) + "</p><pre>" + code(s[5]) + '</pre></div><div class="why fade"><b>' + esc(s[6]) + "</b><span>" + esc(s[7]) + "</span></div>";
            bar.style.width = ((cur + 1) / steps.length) * 100 + "%";
            fly(rows[cur], s);
        }

        function fly(row, s) {
            if (anim) anim.cancel();
            packet.style.setProperty("--c", s[8]);
            var y = row.offsetTop + row.offsetHeight / 2;
            packet.style.top = y + "px";
            if (reduced || !packet.animate) { packet.style.left = X[s[1]] + "%"; packet.style.opacity = 1; return; }
            var frames = s[0] === s[1]
                ? [{ left: (X[s[0]] - 9) + "%", opacity: 0 }, { left: (X[s[0]] - 9) + "%", opacity: 1, offset: .15 }, { left: (X[s[0]] + 9) + "%", opacity: 1, offset: .85 }, { left: (X[s[0]] + 9) + "%", opacity: 0 }]
                : [{ left: X[s[0]] + "%", opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .88 }, { left: X[s[1]] + "%", opacity: 0 }];
            anim = packet.animate(frames, { duration: 1100, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
        }

        function play() {
            if (timer) return;
            playBtn.textContent = "❚❚"; playBtn.setAttribute("aria-label", "Pause");
            if (cur === steps.length - 1) cur = -1;
            go(cur + 1);
            timer = setInterval(function () {
                if (cur === steps.length - 1) { stop(); return; }
                go(cur + 1);
            }, 4200);
        }
        function stop() {
            clearInterval(timer); timer = null;
            playBtn.textContent = "▶"; playBtn.setAttribute("aria-label", "Play");
        }
        playBtn.addEventListener("click", function () { timer ? stop() : play(); });
        $("#flow-next").addEventListener("click", function () { stop(); go(cur + 1); });
        $("#flow-prev").addEventListener("click", function () { stop(); go(cur - 1); });
        document.addEventListener("keydown", function (e) {
            if (e.target.matches("input, textarea")) return;
            var r = lanes.getBoundingClientRect();
            if (r.bottom < 0 || r.top > innerHeight) return;
            if (e.key === "ArrowRight") { stop(); go(cur + 1); }
            if (e.key === "ArrowLeft") { stop(); go(cur - 1); }
        });

        go(0);
        if (!reduced && "IntersectionObserver" in window) {
            var started = false;
            new IntersectionObserver(function (entries, obs) {
                if (entries[0].isIntersecting && !started) { started = true; obs.disconnect(); cur = -1; play(); }
            }, { threshold: .45 }).observe(lanes);
        }
    }

    // PKCE: real verifier and S256 challenge, made in this browser
    var pkceBtn = $("#pkce-go");
    if (pkceBtn) {
        var makePair = function () {
            var v = b64url(crypto.getRandomValues(new Uint8Array(32)));
            var vEl = $("#pkce-v"), cEl = $("#pkce-c");
            vEl.textContent = v;
            if (!crypto.subtle) { cEl.textContent = "(needs https to hash in the browser)"; return; }
            crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)).then(function (h) {
                cEl.textContent = b64url(new Uint8Array(h));
                [vEl, cEl].forEach(function (el) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); });
            });
        };
        pkceBtn.addEventListener("click", makePair);
        makePair();
    }

    // Tampering: change a claim and the signature no longer matches
    var tamperBtn = $("#tamper-go");
    if (tamperBtn) {
        var tampered = false;
        var showTamper = function () {
            $("#tamper-payload").innerHTML = esc('{ "sub": "a1f3c9e2", "admin": ') + '<span style="color:' + (tampered ? "var(--bad)" : "var(--s)") + '">' + tampered + "</span>" + esc(" }");
            $("#tamper-sig").textContent = tampered ? "signature does not match" : "signature matches";
            var b = $("#tamper-badge");
            b.textContent = tampered ? "401" : "200";
            b.className = "badge " + (tampered ? "bad" : "ok");
            tamperBtn.textContent = tampered ? "Put it back" : 'Change "admin" to true';
        };
        tamperBtn.addEventListener("click", function () { tampered = !tampered; showTamper(); });
        showTamper();
    }

    // 401 versus 403
    var gate = $("#gate");
    if (gate) {
        var tok = $("#gate-token"), scope = $("#gate-scope");
        var update = function () {
            scope.disabled = !tok.checked;
            var r = !tok.checked ? ["401", "Unauthorized: no valid token at all", "bad"]
                : scope.checked ? ["200", "Allowed: here is the report", "ok"]
                    : ["403", "Forbidden: logged in, not allowed", "bad"];
            $("#gate-badge").textContent = r[0];
            $("#gate-badge").className = "badge " + r[2];
            $("#gate-text").textContent = r[1];
        };
        tok.addEventListener("change", update); scope.addEventListener("change", update);
        update();
    }

    // Token inspector: live countdown for exp, with a bar from iat to exp
    $$(".token-card").forEach(function (card) {
        var num = function (name) {
            var row = $('tr[data-claim="' + name + '"] td.value span', card);
            return row ? parseInt(row.textContent, 10) : NaN;
        };
        var exp = num("exp"), iat = num("iat");
        var cell = $('tr[data-claim="exp"] td.value', card);
        if (!cell || isNaN(exp)) return;
        var live = document.createElement("span"); live.className = "live";
        var meter = document.createElement("span"); meter.className = "meter"; meter.innerHTML = "<i></i>";
        cell.appendChild(live);
        if (!isNaN(iat) && exp > iat) cell.appendChild(meter);
        var fmt = function (s) { var m = Math.floor(s / 60), r = s % 60; return (m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + ":" + String(r).padStart(2, "0")); };
        var tick = function () {
            var left = exp - Math.floor(Date.now() / 1000);
            live.textContent = left > 0 ? "valid for " + fmt(left) : "expired";
            live.classList.toggle("gone", left <= 0);
            if (!isNaN(iat) && exp > iat) $("i", meter).style.width = Math.max(0, Math.min(100, (left / (exp - iat)) * 100)) + "%";
        };
        tick(); setInterval(tick, 1000);
    });
})();
