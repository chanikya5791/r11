# ShopLite browser acceptance suite

Independent Chromium test repository. Requires the synthetic ShopLite stack running locally; no network interception, stubs, or production endpoint. Tests create fixture records; only run against a disposable stack. UI_URL targets storefront; the operator suite also takes OPERATOR_URL. Supply ADMIN_EMAIL/ADMIN_PASSWORD when overriding the local seed.

```sh
npm ci
npx playwright install chromium
ALLOW_SHOPLITE_TEST_WRITES=1 UI_URL=http://127.0.0.1:5173 OPERATOR_URL=http://127.0.0.1:4188 npm test
```
