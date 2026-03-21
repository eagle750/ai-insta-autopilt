import "../load-env";
import { initTopicHistory } from "./topic-history";

await initTopicHistory();
// eslint-disable-next-line no-console
console.log("instagram_posts table ready");

