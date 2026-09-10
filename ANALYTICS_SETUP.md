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
health information, measurements, temperatures, free-form errors, account IDs, and email addresses
are not accepted as analytics parameters.

## Usage reports

The app sends these consent-gated events:

| Event | Purpose | Parameters |
| --- | --- | --- |
| `app_open` | When an analytics-enabled visit starts | `entry_path`, `language` |
| `app_session_end` | Total visit and active foreground time | `duration_seconds`, `engaged_seconds` |
| `page_view` | Screen traffic | `page_path`, `page_title` |
| `feature_view` | Feature popularity | `feature_key`, `path` |
| `feature_engagement` | Active time in a feature | `feature_key`, `duration_seconds` |

In GA4 Admin, create event-scoped custom dimensions for `feature_key` and `exit_reason`, plus
event-scoped custom metrics for `duration_seconds` and `engaged_seconds` using seconds as the unit.
Then use Explore > Free form:

- `feature_key` with Event count filtered to `feature_view` shows the most-used features;
- `feature_key` with `duration_seconds` filtered to `feature_engagement` shows active feature time;
- `app_open` by Date + hour shows when the app is accessed;
- `app_session_end` with `duration_seconds` and `engaged_seconds` shows visit length and active time.

Hidden-tab time is excluded from active-time measurements. GA4 timestamps every event on receipt;
the app does not send a separate user identifier or a locally stored visit history.
