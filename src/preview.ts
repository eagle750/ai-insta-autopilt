import "./load-env";
import { renderToImage, renderReelFramesToDir } from "./generate/image-renderer";
import { reelFrames } from "./generate/reel-templates";
import {
  architectureTemplate,
  cheatSheetTemplate,
  vsComparisonTemplate,
  factCardTemplate,
  codeTipTemplate,
  timelineTemplate,
} from "./generate/html-templates";
import fs from "fs/promises";

async function preview(): Promise<void> {
  const archHTML = architectureTemplate({
    title: "How Netflix delivers video to 200M users",
    subtitle: "The complete streaming architecture",
    insight: "Edge caches + microservices isolate failures so playback keeps working at planetary scale.",
    stats: [
      { value: "200M+", label: "subscribers" },
      { value: "15K+", label: "CDN edges" },
      { value: "<1s", label: "start latency" },
    ],
    boxes: [
      { id: "user", label: "User Device", desc: "Mobile, TV, Web", role: "user", row: 0, col: 0 },
      { id: "cdn", label: "CDN Edge", desc: "15,000+ servers", role: "cdn", row: 0, col: 1 },
      { id: "api", label: "API Gateway", desc: "Zuul + auth", role: "api", row: 1, col: 0 },
      { id: "micro", label: "Microservices", desc: "500+ services", role: "service", row: 1, col: 1 },
      { id: "db", label: "Cassandra", desc: "User data", role: "database", row: 2, col: 0 },
      { id: "cache", label: "EVCache", desc: "Hot metadata", role: "cache", row: 2, col: 1 },
      { id: "kafka", label: "Kafka", desc: "Event stream", role: "queue", row: 3, col: 0 },
      { id: "s3", label: "S3 Storage", desc: "Encoded video", role: "storage", row: 3, col: 1 },
    ],
    connections: [
      { from: "user", to: "api", label: "browse" },
      { from: "api", to: "db", label: "query" },
      { from: "db", to: "kafka", label: "events" },
      { from: "cdn", to: "micro", label: "miss" },
      { from: "micro", to: "cache", label: "read" },
      { from: "cache", to: "s3", label: "origin" },
    ],
  });

  await fs.mkdir("preview", { recursive: true });
  await renderToImage(archHTML, "preview/architecture.png");
  // eslint-disable-next-line no-console
  console.log("Saved preview/architecture.png");

  const cheatHTML = cheatSheetTemplate({
    title: "TypeScript tricks seniors use daily",
    subtitle: "Level up your TS skills (sparse grid = taller cards)",
    items: [
      { label: "as const", value: "Narrow types to literal values" },
      { label: "satisfies", value: "Validate type without widening" },
      { label: "infer", value: "Extract types from generics" },
      { label: "Omit<T, K>", value: "Remove keys from a type" },
    ],
    columns: 2,
  });
  await renderToImage(cheatHTML, "preview/cheatsheet.png");
  // eslint-disable-next-line no-console
  console.log("Saved preview/cheatsheet.png");

  const vsHTML = vsComparisonTemplate({
    title: "REST vs GraphQL in 2025",
    leftLabel: "REST",
    rightLabel: "GraphQL",
    rows: [
      { aspect: "Endpoints", left: "Multiple URLs, one per resource", right: "Single /graphql endpoint" },
      { aspect: "Data shape", left: "Server decides what to return", right: "Client picks exact fields" },
      { aspect: "Caching", left: "Built-in HTTP caching", right: "Needs custom cache layer" },
      { aspect: "Learning curve", left: "Simple, well understood", right: "Schema + resolvers to learn" },
      { aspect: "Over-fetching", left: "Common problem", right: "Solved by design" },
      { aspect: "Real-time", left: "Needs WebSocket separately", right: "Subscriptions built in" },
    ],
    winner: "tie",
    verdict:
      "For greenfield apps with complex data needs, start with GraphQL and add REST at boundaries. For public APIs and heavy caching, REST still wins.",
  });
  await renderToImage(vsHTML, "preview/comparison.png");
  // eslint-disable-next-line no-console
  console.log("Saved preview/comparison.png");

  const factHTML = factCardTemplate({
    title: "The scale of GitHub in 2025",
    bigNumber: "100M+",
    unit: "developers worldwide",
    description:
      "That means 1 in every 80 humans on Earth has a GitHub account. The platform hosts over 330 million repositories.",
    source: "GitHub Octoverse 2024",
    facts: [
      "3.5 billion contributions were made in 2024 alone",
      "JavaScript is still the #1 language by repository count",
      "India is the fastest-growing developer community on GitHub",
      "AI-assisted coding via Copilot now generates 46% of new code",
    ],
  });
  await renderToImage(factHTML, "preview/fact.png");
  // eslint-disable-next-line no-console
  console.log("Saved preview/fact.png");

  const codeHTML = codeTipTemplate({
    title: "Optional chaining saves 5 lines every time",
    language: "JavaScript",
    badCode: `if (user && user.address) {\n  if (user.address.city) {\n    city = user.address.city;\n  }\n}`,
    goodCode: `const city = user?.address?.city;`,
    explanation:
      "Optional chaining (?.) short-circuits to undefined if any part of the chain is null or undefined. One line instead of nested if-checks.",
    proTip: "Combine with nullish coalescing (??) for safe defaults: const city = user?.address?.city ?? \"Unknown\";",
  });
  await renderToImage(codeHTML, "preview/codetip.png");
  // eslint-disable-next-line no-console
  console.log("Saved preview/codetip.png");

  const timeHTML = timelineTemplate({
    title: "The evolution of React",
    subtitle: "From Facebook experiment to industry standard",
    events: [
      { date: "2013", title: "React launched", desc: "Open-sourced by Facebook" },
      { date: "2015", title: "React Native", desc: "Mobile apps with React" },
      { date: "2016", title: "Fiber rewrite", desc: "Async rendering engine" },
      { date: "2019", title: "Hooks released", desc: "No more class components" },
      { date: "2022", title: "Server components", desc: "React 18 streaming SSR" },
      { date: "2024", title: "React Compiler", desc: "Auto-memoization" },
    ],
  });
  await renderToImage(timeHTML, "preview/timeline.png");
  // eslint-disable-next-line no-console
  console.log("Saved preview/timeline.png");

  const reelHtmlFrames = reelFrames({
    title: "Why your Docker images are 10x too large",
    subtitle: "Most devs make these mistakes",
    slides: [
      {
        heading: "The problem",
        body: "Average Docker image is 1.2GB. Production should be under 100MB.",
      },
      {
        heading: "Multi-stage builds",
        body: "Build in one stage, copy only the binary to alpine.",
      },
      {
        heading: "Skip dev deps",
        body: "npm install --production. Dev tools don't belong in prod.",
      },
      {
        heading: "Use .dockerignore",
        body: "node_modules, .git, tests — keep them out.",
      },
    ],
    stats: [
      { value: "14x", label: "smaller with alpine" },
      { value: "80%", label: "reduction possible" },
      { value: "<100MB", label: "target size" },
    ],
  });

  await renderReelFramesToDir(reelHtmlFrames, "preview", "reel-frame");
  for (let i = 0; i < reelHtmlFrames.length; i++) {
    // eslint-disable-next-line no-console
    console.log(`Saved preview/reel-frame-${i}.png`);
  }

  // eslint-disable-next-line no-console
  console.log("\nAll previews saved in ./preview/ folder. Open them to check!");
}

preview().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
