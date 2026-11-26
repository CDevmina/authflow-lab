# Asgardeo setup

These are the settings the app expects. Console labels can move around between Asgardeo releases,
so if something isn't where this says, search the [Asgardeo docs](https://wso2.com/asgardeo/docs/)
for the setting name.

## 1. The application

1. **Applications → New Application → Traditional Web Application.** Pick OpenID Connect.
2. Name: `authflow-lab`.
3. Authorized redirect URL: `http://localhost:8080/login/oauth2/code/asgardeo`.
   Add `https://<your live host>/login/oauth2/code/asgardeo` once the app is deployed.
4. Open the **Protocol** tab and set:
   - Allowed grant types: **Code** and **Refresh Token**
   - Allowed origins: `http://localhost:8080` (and your live origin later)
   - PKCE: **Mandatory**
   - Access token type: **JWT** (otherwise the access token is opaque and the inspector can't
     show its claims)
5. Copy the client ID and client secret into your `.env`. Never commit them.
6. Under **User Attributes**, tick email and name if you want them in the ID token.

If logout complains about the redirect URI, also add `http://localhost:8080/` as an authorized
redirect URL. That's where the app asks to be sent after the provider ends the session.

## 2. The admin permission

The admin endpoint checks for a scope in the access token. Asgardeo only puts the scope in the
token when the user holds a role that grants it, which is how the 403 for normal users happens.

1. **Resources → API Resources → New API Resource.**
   - Identifier: `https://authflow-lab/api` (any unique string, it doesn't need to resolve)
   - Display name: `authflow-lab API`
   - Scope: `authflow:admin`, display name "Admin report"
   - Keep **Requires authorization** on.
2. Back in your application, open **API Authorization → Authorize an API Resource**. Pick the
   API, tick `authflow:admin`, and set the policy to **Role-Based Access Control**.
3. **User Management → Roles → New Role.** Name it `admin`, audience **Application**
   (`authflow-lab`), and give it the `authflow:admin` permission.
4. Create two users. Assign only one of them to `admin`.

If you used a different scope name, set `ADMIN_SCOPE` to match.

## 3. Check it

Log in as each user and open the token inspector. The admin user's access token should list
`authflow:admin` under `scope`. The other user's token won't, and the API demo page will show a
403 with `insufficient_scope` when they try the admin endpoint.
