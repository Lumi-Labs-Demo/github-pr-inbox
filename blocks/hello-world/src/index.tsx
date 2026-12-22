import "@notionhq/custom-blocks/nds.css"
import { NotionDataSource, type DataSourceQueryItem } from "@notionhq/custom-blocks/data-sources"
import { openPage, openExternalUrl } from "@notionhq/custom-blocks/navigation"
import type { NotionPageData } from "@notionhq/custom-blocks/pages"
import { NotionCustomBlock, useQuerySubscription } from "@notionhq/custom-blocks/react"
import { useMemo, useState } from "react"
import ReactDOM from "react-dom/client"
import "./index.css"

type State = "Open" | "Draft" | "Merged" | "Closed" | "All"
function text(row: NotionPageData, key: string) {
  const p = row.getPropertyByKey(key)
  if (p?.type === "title") return (p.title ?? []).map(t => t.plainText).join("")
  if (p?.type === "rich_text") return (p.richText ?? []).map(t => t.plainText).join("")
  return ""
}
function extract(item: DataSourceQueryItem) {
  const row = item.data
  const state = row.getPropertyByKey("state"), num = row.getPropertyByKey("number"), date = row.getPropertyByKey("updated"), labels = row.getPropertyByKey("labels"), url = row.getPropertyByKey("github")
  return { row: item.page, title: text(row, "title") || "Untitled pull request", state: state?.type === "select" ? state.select?.name || "Unknown" : "Unknown", repo: text(row, "repository"), author: text(row, "author"), number: num?.type === "number" ? num.number : null, updated: date?.type === "date" ? date.date?.start : undefined, labels: labels?.type === "multi_select" ? (labels.multiSelect ?? []).map(l => l.name) : [], github: url?.type === "url" ? url.url : null, head: text(row, "head"), base: text(row, "base") }
}
const tabs: State[] = ["Open", "Draft", "Merged", "Closed", "All"]
function formatDate(s?: string) { if (!s) return ""; const d = new Date(s); return isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat(undefined, {month:"short", day:"numeric", year:"numeric"}).format(d) }
function App() {
  const [tab, setTab] = useState<State>("Open")
  const [search, setSearch] = useState("")
  const [navError, setNavError] = useState("")
  const result = useQuerySubscription(NotionDataSource.fromKey("prs").createQuery({ sorts: [{key:"updated", direction:"descending"}] }), { limit: 999 })
  const { items, hasMore } = result
  const isLoading = result.status === "loading"
  const error = result.status === "error" ? result.error : undefined
  const rows = useMemo(() => items.map(extract), [items])
  const filtered = rows.filter(p => (tab === "All" || p.state === tab) && [p.title,p.repo,p.author,String(p.number ?? ""),...p.labels].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
  async function openRow(row: DataSourceQueryItem["page"]) { const r = await openPage(row, {mode:"side_peek"}); if (r.status === "error") setNavError(r.error.message) }
  async function openLink(url: string) { const r = await openExternalUrl(url); if (r.status === "error" && r.error.code !== "user_decline") setNavError(r.error.message) }
  return <main className="inbox">
    <header className="header"><div><div className="eyebrow"><span className="dot"/> PULL REQUESTS</div><h1>PR inbox</h1><p>Keep an eye on work moving through your repositories.</p></div><div className="header-icon" aria-hidden="true">↗</div></header>
    <div className="toolbar"><div className="tabs" role="group" aria-label="Filter by pull request state">{tabs.map(t => <button key={t} type="button" className={tab === t ? "tab active" : "tab"} aria-pressed={tab === t} onClick={() => setTab(t)}>{t} <span>{rows.filter(r => t === "All" || r.state === t).length}</span></button>)}</div><label className="search"><span aria-hidden="true">⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search PRs" aria-label="Search pull requests" /></label></div>
    {hasMore && <div className="notice">Showing the most recently updated 999 PRs. Counts and search cover only these results.</div>}
    {navError && <div className="notice" role="alert">Could not open link: {navError} <button onClick={() => setNavError("")}>Dismiss</button></div>}
    {error ? <div className="empty"><strong>Couldn’t load pull requests</strong><p>{error.message}. Check access to the connected database.</p></div> : isLoading && !items.length ? <div className="empty">Loading pull requests…</div> : filtered.length === 0 ? <div className="empty"><strong>No pull requests found</strong><p>{search ? "Try a different search or state." : `There are no ${tab === "All" ? "" : tab.toLowerCase() + " "}pull requests to show.`}</p></div> : <div className="list">{filtered.map(p => <article className="row" key={p.row.target.pageId}>
      <div className={'state-icon ' + p.state.toLowerCase()} aria-hidden="true">{p.state === "Merged" ? "⑂" : p.state === "Closed" ? "×" : p.state === "Draft" ? "◌" : "⑂"}</div>
      <div className="row-body"><div className="row-top"><button className="title" onClick={() => openRow(p.row)}>{p.title}</button><span className={'badge ' + p.state.toLowerCase()}>{p.state}</span></div>
      <div className="meta">{p.repo && <span>{p.repo}</span>}{p.number != null && <span>#{p.number}</span>}{p.author && <span>by {p.author}</span>}{p.updated && <span>Updated {formatDate(p.updated)}</span>}</div>
      {(p.head || p.base || p.labels.length > 0) && <div className="details">{p.head && p.base && <span className="branches">{p.head} → {p.base}</span>}{p.labels.map(l => <span className="label" key={l}>{l}</span>)}</div>}</div>
      {p.github && <button className="link" aria-label={`Open ${p.title} on GitHub`} onClick={() => openLink(p.github!)}>GitHub ↗</button>}
    </article>)}</div>}
    <footer>{isLoading && items.length > 0 ? "Refreshing…" : `${filtered.length} ${filtered.length === 1 ? "pull request" : "pull requests"} shown`}{hasMore ? " · partial results" : ""}</footer>
  </main>
}
const root = document.getElementById("root")
if (!root) throw new Error("Missing #root element")
ReactDOM.createRoot(root).render(<NotionCustomBlock><App /></NotionCustomBlock>)
