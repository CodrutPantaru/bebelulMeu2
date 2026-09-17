# Analytics setup

The app uses Google Analytics 4 in basic consent mode. The Google tag is not downloaded and no
analytics event is sent until the user explicitly allows analytics.

## Production configuration

The premium production build is configured for the `bebelulmeu.ro` web stream:

```js
window.__env__.ENABLE_ANALYTICS = true;
window.__env__.GA_MEASUREMENT_ID = 'G-2H2QD3MGNL';
```

These values are production defaults. Runtime values in `window.__env__` can override them. The
development and ad-supported builds remain disabled unless they receive explicit runtime values.

For the GA4 property:

- set event data retention to 2 months, matching the Privacy Policy;
- keep Google Signals and ad personalization disabled;
- do not create dimensions from free-form or child-related data;
- verify consent in Google Tag Assistant before release.

The client allowlists analytics metadata and removes query strings from page paths. Child names,
health information, measurements, temperatures, free-form errors, and email addresses are not
accepted as analytics parameters. With renewed consent (v2), the authenticated Supabase UUID is
sent as GA4 User ID. This ID can be matched to an account internally; never send email or names.

## Usage reports

The app sends these consent-gated events:

| Event | Purpose | Parameters |
| --- | --- | --- |
| `app_open` | When an analytics-enabled visit starts | `entry_path`, `language` |
| `app_session_end` | Total visit and active foreground time | `duration_seconds`, `engaged_seconds` |
| `page_view` | Screen traffic | `page_path`, `page_title` |
| `feature_view` | Feature popularity | `feature_key`, `path` |
| `feature_engagement` | Active time in a feature | `feature_key`, `duration_seconds` |
| `account_access` | Authenticated account visit | `account_type`, `access_source`, `entry_path`; GA4 User ID is set separately |

In GA4 Admin, create event-scoped custom dimensions for `feature_key`, `exit_reason`,
`account_type`, and `access_source`; create a user-scoped custom dimension for the
`account_type` user property. Do not register `user_id` as a custom dimension. Add
event-scoped custom metrics for `duration_seconds` and `engaged_seconds` using seconds as the unit.
Then use Explore > Free form:

- `feature_key` with Event count filtered to `feature_view` shows the most-used features;
- `feature_key` with `duration_seconds` filtered to `feature_engagement` shows active feature time;
- `app_open` by Date + hour shows when the app is accessed;
- `app_session_end` with `duration_seconds` and `engaged_seconds` shows visit length and active time.

Hidden-tab time is excluded from active-time measurements. GA4 timestamps every event on receipt;
the app does not store a separate local visit history. GA4 User ID is available only for
consenting authenticated visitors; anonymous visits remain unattributed to an account. GA4
automatically provides coarse geography, device, and traffic acquisition dimensions. The
`access_source` event parameter records a known UTM source, external referrer hostname, or
`direct`; it is not a precise physical location.
