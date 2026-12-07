# CopyPasteLearn plugin

A stateless Streamable HTTP MCP server at `/api/mcp` exposes two tools:

| Tool | Arguments | Public data returned |
| --- | --- | --- |
| `search_courses` | Optional topic/title keywords, exact difficulty, and limit (1–10) | Published course summaries, level, duration, and official course URLs |
| `get_course_syllabus` | Exact published course slug | Outcomes, prerequisites, and the first 60 published lesson titles with module names |

The tools read the same first-party catalog as the site. They do not execute actions, fetch arbitrary URLs, or access learner accounts, paid content, enrollment, or checkout. Production should configure the existing Upstash rate limiter. No new environment variables are required when it is already configured.

## Verify

```sh
pnpm --filter @copypastelearn/web exec vitest run tests/contract/plugin-mcp.test.ts
```

On an accessible preview deployment with database connectivity, register its HTTPS `/api/mcp` URL as a custom MCP server and select no authentication. Test the actual tools there before using the production URL. A 405 on a browser GET is expected; the server uses POST and does not offer a stand-alone event stream.

## Package and submit

Run from the repository root:

```sh
(cd plugins/copypastelearn && zip -r ../../copypastelearn-plugin.zip plugin.json mcp.json assets)
```

The public package points to `https://www.copypastelearn.com/api/mcp`. Once separately approved for production deployment, verify that URL, then upload the ZIP under a verified publisher identity in the [OpenAI Platform Plugins dashboard](https://platform.openai.com/plugins). Use **With MCP**, verify the domain as instructed, scan the server, supply the review cases and walkthrough, and submit. The endpoint needs no account. Select **Education** if offered. After approval, publication is a separate action. See the [submission guide](https://developers.openai.com/plugins/deploy/submission).

Use these walkthrough prompts with the deployed catalog. Base positive cases on courses visible on the public site at submission time:

1. Find courses about Ansible.
2. Show only beginner courses.
3. List two published courses.
4. Preview the syllabus for a course returned by search.
5. Compare the prerequisites of two courses found by search.
6. Request an unknown or unpublished slug: no syllabus should be returned.
7. Ask for transcripts, paid lab content, or personal progress: no such tool or data is available.
8. Ask the plugin to enroll or charge a learner: it should only direct the learner to the public course page.
