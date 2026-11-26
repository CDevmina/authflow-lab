# 5-minute walkthrough script

For a recorded demo aimed at a non-technical buyer: someone who signs off on a login or identity
product but doesn't read code. About 700 spoken words, which lands around five minutes at a
relaxed pace.

**Before you record:** open the live site a minute early so it has woken up. Have two test
users ready, one with the admin role ("Priya, the manager") and one without ("Sam, from sales").
Use a fresh browser window so no old session is hanging around.

---

## 0:00 to 0:40 · The problem

*[On screen: the home page.]*

Every company that builds software has the same question to answer: who is this person, and what
are they allowed to do?

Most teams get the first half right. People can log in. The second half is where things go wrong.
Someone who should only see sales numbers ends up able to open the admin pages, or someone who
left the company still has a session that works.

In the next five minutes I'll show you how a modern login setup answers both questions, and
what it looks like when it says no.

## 0:40 to 1:40 · Logging in

*[Click "Log in and inspect my tokens". The Asgardeo login page appears.]*

The first thing to notice is that I've left our app. This is Asgardeo, an identity service. Our
app never sees my password. It only finds out that Asgardeo vouches for me.

That matters for you because it means one place to manage people. When someone joins, you add
them once. When they leave, you switch them off once, and every app that trusts Asgardeo stops
letting them in.

*[Log in as Sam.]*

I'm logging in as Sam from sales. Behind the scenes our app sent a one-time secret challenge
along with the request, so even if someone grabbed the reply on the way back, they couldn't use
it. That step is called PKCE, and it's now the recommended way to do this.

## 1:40 to 2:50 · What came back

*[The token inspector page.]*

Asgardeo handed our app two digital passes. Think of them like a building pass and a key card.

The first one, the ID token, is the building pass. It says who Sam is. Each line here is one fact
about him, and the right-hand column explains it in plain words.

*[Point at "iss", "exp" and "nonce".]*

This line says who issued the pass. This one says when it expires, usually within the hour, so a lost
pass stops working on its own. And this one is a random value our app made up before the login
and checked afterwards, so nobody can replay an old pass.

*[Scroll to the access token and point at "scope".]*

The second one, the access token, is the key card. It lists which doors Sam can open. Right now
it has the basics, but not the admin permission. And look at the top of the page: "Admin access:
not allowed". Our app asked for admin rights, and Asgardeo left them out because Sam doesn't have
the admin role.

## 2:50 to 3:50 · Being logged in isn't the same as being allowed

*[Go to the API demo page. Click "Call /api/me".]*

Now let's use that key card. This first door is open to anyone who's logged in. Green, 200, it
worked.

*[Click "Call /api/admin/report".]*

This second door is the admin report. Red, 403, forbidden. And notice the reason: the API knows
exactly who Sam is, it just won't let him in. The response even says why: insufficient scope.

That's the point I'd want you to take away. Plenty of systems check whether someone is logged in
and stop there. This one checks what they're allowed to do, on every single request.

## 3:50 to 4:30 · Logging out properly

*[Click "Log out", then click "Log in" again.]*

Last thing: logging out. When I click this, our app clears its own session and then tells
Asgardeo to end the session too.

*[The Asgardeo login page asks for a password again.]*

See, it's asking for the password again. A lot of apps skip this step. You click log out, but the
identity provider still remembers you, so the next person on that shared laptop walks straight
back in.

*[Log in as Priya, go to the API demo and call the admin report: green, 200.]*

And here's Priya, the manager. Same app, same door, and this time it opens, because her role
grants the admin permission.

## 4:30 to 5:00 · Wrap up

*[Back on the home page.]*

So that's the full loop: one trusted place to sign in, passes that expire on their own,
permissions checked on every request, and a logout that actually logs you out.

This demo runs on Microsoft Azure and deploys automatically whenever the code changes, with every
change tested first. I'm happy to walk through how it would fit with the tools your team already
uses.

---

## If they ask

- **"What if Asgardeo goes down?"** Nobody can start a new login until it's back, but people
  already signed in keep working until their pass expires. That's the same with any identity
  provider, which is why they run with high availability.
- **"Can we use our own provider?"** Yes. The app also runs against Keycloak by changing
  settings, not code. Anything that speaks OpenID Connect works the same way.
- **"Where are passwords stored?"** Only at the identity provider. This app never receives them.
