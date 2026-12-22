import { Worker } from "@notionhq/workers"
const worker = new Worker()
export default worker
worker.customBlock("prInbox", {
  name: "PR inbox", description: "Browse pull requests from your GitHub-synced database.",
  icon: { type: "emoji", emoji: "📬" }, slashCommand: "pr-inbox", version: 1,
  path: "./blocks/hello-world", command: "npx vite build", output: "dist",
  grants: [
    { action: "page.read", resource: "data_source:prs" },
    { action: "network.fetch", resource: "https://github.com" },
  ],
  dataSources: { prs: { name: "Pull requests", properties: {
    title: { name: "Title", type: "title" }, state: { name: "State", type: "select" },
    repository: { name: "Repository", type: "rich_text" }, author: { name: "Author (GitHub)", type: "rich_text" },
    number: { name: "PR Number", type: "number" }, updated: { name: "Updated At", type: "date" },
    labels: { name: "Labels", type: "multi_select" }, github: { name: "GitHub URL", type: "url" },
    head: { name: "Head Branch", type: "rich_text" }, base: { name: "Base Branch", type: "rich_text" }
  } } }
})
