# Learning AI in 100 Days

**Started: Day 1 — March 21, 2026**  
**Audience:** Complete beginners curious what AI is, how it works, and how the pieces fit together.  
**Format:** Each day is written for a **carousel** — use the hook as cover text, then one idea per slide.

---

## How to use this file

- Post **one day per carousel**; increment the day number in your cover (“Day 17 of Learning AI”).
- Keep slides **short**; the bullets below are slide copy you can trim.
- Optional: add your own example or screenshot on the last slide.

---

## Phase 1 — What is AI? (Days 1–14)

### Day 1 of Learning AI — What is “AI,” really?

**Hook:** You’re already surrounded by AI. Let’s define it once, clearly.

1. **AI (Artificial Intelligence)** = systems that do tasks that usually need human-like judgment (recognizing speech, recommending, answering questions).
2. **Important nuance:** Most AI today is **narrow** — great at one job, not “human-level everything.”
3. **It’s not magic.** It’s **math + data + compute**, tuned on examples or rules.
4. **Today’s takeaway:** AI = tools that **learn patterns** from data to **predict or generate** outputs.

---

### Day 2 of Learning AI — Narrow AI vs the sci‑fi dream

**Hook:** “True AI” in movies ≠ what we ship in products.

1. **Narrow AI:** Built for **one domain** (spam filter, face unlock, chatbot). That’s 99% of what you use.
2. **General AI (AGI):** Hypothetical system that **matches humans across most tasks**. Still research / debate — not a product category yet.
3. **Why it matters:** Hype often mixes the two. **Set expectations:** today’s tools are powerful but **specialized**.
4. **Takeaway:** Learn **what each tool is good at**, not “will it think like a person.”

---

### Day 3 of Learning AI — A 60-second history

**Hook:** Three waves — rules, learning, and “scale.”

1. **Early AI:** Hand-written **rules** (“if email has FREE!!! → spam”). Brittle when the world changes.
2. **Machine learning:** **Learn from data** instead of only writing rules.
3. **Deep learning + big data:** **Neural nets** + lots of data + GPUs → vision, speech, language breakthroughs.
4. **Recent era:** **Huge models** (LLMs) trained on internet-scale text → chat, code, reasoning-ish behavior.
5. **Takeaway:** Progress = **more data, better algorithms, more compute** — plus clever engineering.

---

### Day 4 of Learning AI — Data is the curriculum

**Hook:** Models don’t “know” the world; they mirror what they’ve seen.

1. **Training data** = examples the model learns from (text, images, labels, ratings).
2. **Garbage in, garbage out:** Biased or messy data → biased or messy behavior.
3. **Data isn’t “truth”** — it’s **a sample** of what was collected (often incomplete).
4. **Takeaway:** Good AI work is often **good data work** (cleaning, labeling, privacy, fairness).

---

### Day 5 of Learning AI — Algorithm vs model

**Hook:** The recipe vs the cake.

1. **Algorithm** = the **procedure** (e.g. how to adjust weights during training).
2. **Model** = the **trained artifact** (weights + architecture) that maps inputs → outputs.
3. **Training** = running the algorithm on data until the model gets good enough.
4. **Inference** = using the **finished model** to make predictions on new inputs.
5. **Takeaway:** You **train** once (expensive), **infer** many times (what users hit).

---

### Day 6 of Learning AI — Machine learning in one diagram

**Hook:** Learn a pattern, apply the pattern.

1. **Input** (email text) → **ML model** → **output** (spam or not).
2. **Learning** = adjusting internal knobs so **errors go down** on training examples.
3. **Goal:** Do well on **new** examples it hasn’t memorized.
4. **Takeaway:** ML is **generalization**, not memorization (when it works).

---

### Day 7 of Learning AI — Supervised learning

**Hook:** Learning with an answer key.

1. You get **pairs**: input + **correct label** (image + “cat”, sentence + translation).
2. The model learns a **mapping** from inputs to labels by minimizing mistakes.
3. Classic uses: **classification** (which category?) and **regression** (what number?).
4. **Takeaway:** Supervised = **teach with examples that include the right answer.**

---

### Day 8 of Learning AI — Unsupervised learning

**Hook:** Finding structure without labels.

1. Data **without** answer keys: only inputs (all customer transactions, all documents).
2. Common goals: **clusters** (groups), **anomalies**, **compressions** (summaries, embeddings).
3. **Use case:** Explore data, segment users, reduce dimensions for visualization.
4. **Takeaway:** Unsupervised = **discover patterns**, not “predict this label.”

---

### Day 9 of Learning AI — Reinforcement learning (intuition)

**Hook:** Learning from trial and error + rewards.

1. An **agent** takes **actions** in an **environment**, gets **rewards** or penalties.
2. It learns a **policy**: “in this situation, what should I do next?”
3. Famous wins: games, robotics — **not** how LLMs are mainly trained (that’s different).
4. **Takeaway:** RL = **optimize behavior** toward a goal over time.

---

### Day 10 of Learning AI — Training vs inference

**Hook:** Factory vs delivery truck.

1. **Training:** Expensive phase — lots of GPUs, huge datasets, many iterations.
2. **Inference:** Cheap**er** per query — one forward pass through the model to get an answer.
3. **Product angle:** Companies care about **latency, cost, reliability** at inference.
4. **Takeaway:** Building AI products = **both** training/fine-tuning **and** serving at scale.

---

### Day 11 of Learning AI — Overfitting: the “memorized the exam” problem

**Hook:** Perfect on practice, bad on the real test.

1. **Overfitting** = model learns **noise** in training data, not the real pattern.
2. Signs: great train accuracy, **poor** performance on new data.
3. **Mitigations:** more data, simpler model, regularization, better validation.
4. **Takeaway:** The goal is **real-world performance**, not winning the training set.

---

### Day 12 of Learning AI — Features and labels

**Hook:** What goes in, what we want out.

1. **Features** = measurable inputs the model uses (pixels, words, user age, etc.).
2. **Labels** = what you predict in supervised learning (spam/ham, price, category).
3. **Feature engineering** = choosing/transforming inputs so learning is easier (still important outside pure deep learning).
4. **Takeaway:** Clear **features + labels** = clearer learning problem.

---

### Day 13 of Learning AI — Train / validation / test

**Hook:** Don’t grade the exam you studied from.

1. **Training set** = learn the pattern.
2. **Validation set** = tune choices (architecture, hyperparameters) **without** peeking at the final test.
3. **Test set** = **final** honest estimate of real-world performance.
4. **Takeaway:** Leaking test data into decisions = **lying to yourself** about accuracy.

---

### Day 14 of Learning AI — Week 2 recap

**Hook:** You now speak beginner ML.

1. AI today is mostly **narrow**, **data-driven**, and **statistical**.
2. **Supervised / unsupervised / RL** = three big learning styles.
3. **Train vs infer**, **overfitting**, **splits** = how serious builders think.
4. **Next week:** how **neural networks** turn data into layered patterns.

---

## Phase 2 — Neural networks & deep learning (Days 15–35)

### Day 15 of Learning AI — Neurons are just math blocks

**Hook:** “Neuron” sounds biological; it’s a weighted sum + nonlinearity.

1. Each neuron combines inputs with **weights**, adds **bias**, passes through an **activation** function.
2. **Nonlinearity** is key: stacking linear layers only = still linear. Activations add **expressiveness**.
3. **Takeaway:** A neuron = **tiny decision boundary builder.**

---

### Day 16 of Learning AI — Layers = hierarchy of patterns

**Hook:** Edges → shapes → objects.

1. **Deep** = many layers; early layers often catch **simple** patterns, later layers **compose** them.
2. This hierarchy is why deep learning works well for vision, speech, language.
3. **Takeaway:** Depth = **automatic feature learning** (less hand-crafting).

---

### Day 17 of Learning AI — Loss functions: how wrong are we?

**Hook:** The model needs a score to minimize.

1. **Loss** = a number measuring **error** (wrong classification, far-off prediction).
2. Training = adjust weights to **reduce loss** on batches of data.
3. Different tasks → different losses (cross-entropy, MSE, etc.) — same idea.
4. **Takeaway:** No loss → no learning direction.

---

### Day 18 of Learning AI — Gradient descent (no calculus panic)

**Hook:** Walk downhill in the dark with a flashlight.

1. Think of loss as **terrain**; the model moves weights **downhill** toward lower loss.
2. **Learning rate** = step size (too big = unstable, too small = slow).
3. **Takeaway:** Training is **iterative improvement**, not one magic solve.

---

### Day 19 of Learning AI — Backpropagation (10,000-foot view)

**Hook:** Blame assignment for every knob.

1. **Forward pass:** input → prediction → loss.
2. **Backward pass:** compute how **each weight** affected the loss (using the chain rule — automatically in frameworks).
3. **Takeaway:** Backprop = **credit assignment** so every weight knows how to adjust.

---

### Day 20 of Learning AI — What “parameters” means

**Hook:** When people say “7B model”…

1. **Parameters** ≈ all **learnable weights** (billions in large models).
2. More parameters can mean **more capacity** — also more data/compute needed.
3. **Takeaway:** Bigger ≠ always better for your use case (cost, speed, overfitting).

---

### Day 21 of Learning AI — CNNs: built for images

**Hook:** Share patterns across space.

1. **Convolution** scans local patches (edges, textures) across the image.
2. **Pooling** reduces size; stacks build **hierarchical** visual features.
3. **Takeaway:** CNNs exploit **grid structure** (photos, video frames).

---

### Day 22 of Learning AI — Sequence models before Transformers

**Hook:** Order matters in language.

1. **RNNs** process sequences step-by-step; early NLP and speech used them.
2. **Limitation:** long-range dependencies are hard; training can be slow.
3. **Takeaway:** We needed a better **“attention to context”** idea → hello Transformers.

---

### Day 23 of Learning AI — The Transformer idea

**Hook:** Attention is the main character.

1. **Self-attention** lets each token **look at** other tokens and decide what to focus on.
2. **Parallelizable** more than old RNNs → scales with modern GPUs.
3. **Takeaway:** Transformers = **soft, learnable routing of information** across the whole sequence.

---

### Day 24 of Learning AI — Tokens: how models “see” text

**Hook:** Text becomes a sequence of IDs.

1. **Tokenization** splits text into **tokens** (subwords), each mapped to a number.
2. Same meaning can be **multiple tokens**; languages tokenize differently.
3. **Takeaway:** Model limits (context length) are often in **tokens**, not “words.”

---

### Day 25 of Learning AI — Embeddings: meaning as vectors

**Hook:** Similar ideas land nearby in space.

1. **Embedding** = numeric vector representing a word, sentence, or image.
2. **Semantic similarity** often ≈ **vector similarity** (cosine distance).
3. **Takeaway:** Embeddings power **search, RAG, recommendations.**

---

### Day 26 of Learning AI — Encoder–decoder intuition

**Hook:** Compress meaning, then expand into a new form.

1. **Encoder** reads input into a **rich internal representation**.
2. **Decoder** generates output (translation, summary, caption).
3. **Takeaway:** Many seq2seq tasks fit this **read → represent → write** pattern.

---

### Day 27 of Learning AI — Pre-training vs fine-tuning

**Hook:** Learn the world first, then the job.

1. **Pre-training** on huge generic data (e.g. internet text) → broad language/statistics.
2. **Fine-tuning** on smaller specific data → follow instructions, brand voice, domain terms.
3. **Takeaway:** Specialization is **cheaper** than training from scratch.

---

### Day 28 of Learning AI — Transfer learning

**Hook:** Don’t relearn edges from zero.

1. Reuse a model trained on a **large** task for a **smaller** related task.
2. Often freeze early layers, train later layers (or add a small head).
3. **Takeaway:** Standing on giants’ shoulders = **faster + less data.**

---

### Day 29 of Learning AI — Regularization & dropout (intuition)

**Hook:** Don’t let the network cheat by memorizing.

1. **Regularization** penalizes complexity so the model **generalizes**.
2. **Dropout** randomly turns neurons off during training → robustness.
3. **Takeaway:** Fighting overfitting is **standard hygiene.**

---

### Day 30 of Learning AI — Batch norm & stable training

**Hook:** Keep scales sane so learning doesn’t explode.

1. Deep nets can suffer **unstable activations**; normalization layers help.
2. **Batch norm** adjusts distributions inside the network (conceptual: “stay in a good range”).
3. **Takeaway:** Modern architectures include **tricks for trainability**, not just “more layers.”

---

### Day 31 of Learning AI — Optimizers beyond basic gradient descent

**Hook:** Smarter steps downhill.

1. **SGD** = simple; **Momentum** = remember direction; **Adam** = adaptive per-parameter steps.
2. Optimizer choice affects **speed and stability** of training.
3. **Takeaway:** Frameworks default to strong optimizers — know **why** they exist.

---

### Day 32 of Learning AI — Learning rate schedules

**Hook:** Big steps early, small steps late.

1. Start **higher** to move fast; end **lower** to settle into a good minimum.
2. **Warmup** sometimes used for stability in large models.
3. **Takeaway:** Training is **dynamic** — hyperparameters change over time.

---

### Day 33 of Learning AI — GPUs vs CPUs for AI

**Hook:** Matrix math wants parallel silicon.

1. Neural nets = mostly **linear algebra** done **in parallel** → GPUs/TPUs shine.
2. CPUs fine for glue logic, small models, prototyping.
3. **Takeaway:** AI scaling is **hardware + software** together.

---

### Day 34 of Learning AI — Floating point & mixed precision

**Hook:** Save memory, keep accuracy (mostly).

1. **FP32, FP16, BF16, INT8** — different **precision** tradeoffs.
2. **Quantization** = lower precision weights/activations → faster/cheaper inference.
3. **Takeaway:** Deployment often **shrinks** models from lab precision to product precision.

---

### Day 35 of Learning AI — Phase 2 recap

**Hook:** You understand the “stack” under modern models.

1. Neurons → layers → loss → gradients → optimizers.
2. CNNs for grids; **Transformers** for sequences; **embeddings** for meaning.
3. **Pre-train + fine-tune + deploy** is the modern product loop.

---

## Phase 3 — LLMs, prompts, RAG (Days 36–55)

### Day 36 of Learning AI — What is an LLM?

**Hook:** Autocomplete at civilization scale.

1. **Large Language Model** = Transformer trained to **predict the next token** (and related objectives).
2. It **doesn’t “know”** facts like a database — it **generates likely text** given patterns.
3. **Takeaway:** Treat outputs as **probabilistic**, verify when it matters.

---

### Day 37 of Learning AI — Context window

**Hook:** The model’s short-term memory limit.

1. **Context** = all tokens you can feed in one forward pass (prompt + docs + chat).
2. Too long → truncated or summarized; **cost** often scales with length.
3. **Takeaway:** Design apps around **what fits** + **what’s most relevant.**

---

### Day 38 of Learning AI — Temperature & sampling

**Hook:** Creativity dial vs robot mode.

1. **Low temperature** → safer, more deterministic outputs.
2. **High temperature** → more diverse, riskier (more mistakes/hallucinations).
3. **Top-p / top-k** = other sampling knobs limiting token choices.
4. **Takeaway:** Same model, **different settings** = different product behavior.

---

### Day 39 of Learning AI — Zero-shot, one-shot, few-shot

**Hook:** Teach in the prompt without weight updates.

1. **Zero-shot:** instructions only.
2. **One/few-shot:** add **examples** in the prompt → steers format and style.
3. **Takeaway:** Prompting = **lightweight “programming”** of behavior.

---

### Day 40 of Learning AI — Chain-of-thought (why “think step by step” works)

**Hook:** More tokens for reasoning, sometimes better answers.

1. Asking the model to **show steps** can improve **multi-step** problems.
2. Not magic — can still be wrong confidently (**hallucination**).
3. **Takeaway:** Use structured reasoning for **math, logic, planning** tasks — **verify**.

---

### Day 41 of Learning AI — Hallucinations

**Hook:** Fluent ≠ true.

1. Models optimize for **plausible** continuation, not verified truth.
2. **Mitigations:** retrieval (RAG), tools, human review, citations, smaller claims.
3. **Takeaway:** In high-stakes domains, **trust but verify**.

---

### Day 42 of Learning AI — Prompt engineering basics

**Hook:** Clarity beats cleverness.

1. **Role + task + format + constraints** (audience, length, tone).
2. Give **examples** when format matters (JSON, tables).
3. **Iterate:** test, compare, refine — like UX copy for models.

---

### Day 43 of Learning AI — System vs user messages

**Hook:** Layered instructions.

1. **System** = stable rules (brand, safety, tool policy).
2. **User** = the actual request.
3. **Assistant** = prior replies in multi-turn chat.
4. **Takeaway:** Good apps **engineer the system prompt** carefully.

---

### Day 44 of Learning AI — RAG in plain English

**Hook:** Open-book exam instead of closed-book guessing.

1. **Retrieve** relevant documents/chunks from a **knowledge base**.
2. **Augment** the prompt with that text.
3. **Generate** answer grounded in those sources (still check citations).
4. **Takeaway:** RAG = **reduce hallucination** + **use private/proprietary data.**

---

### Day 45 of Learning AI — Vector databases (conceptual)

**Hook:** Search by meaning, not just keywords.

1. Embed queries and documents → **vectors**.
2. **Nearest neighbor search** finds similar meaning fast (with indexes like HNSW).
3. **Takeaway:** Vector DB = **infrastructure for semantic search** at scale.

---

### Day 46 of Learning AI — Chunking strategies

**Hook:** RAG lives or dies by how you slice documents.

1. Too small → **missing context**; too large → **noise** in the prompt.
2. Overlap chunks to not **cut sentences** awkwardly.
3. **Takeaway:** Chunking is a **product decision**, not a footnote.

---

### Day 47 of Learning AI — Agents (high level)

**Hook:** Model + loop + tools.

1. **Agent** = model decides **actions** (call API, search, run code) in a **loop** until done.
2. Risks: runaway loops, unsafe tools, cost explosions.
3. **Takeaway:** Agents = **powerful** and need **guardrails + monitoring.**

---

### Day 48 of Learning AI — Tool / function calling

**Hook:** LLM as router, not calculator.

1. Model outputs **structured** calls: which function + arguments.
2. Your code **executes** and returns results to the model.
3. **Takeaway:** This is how assistants **book flights, query DBs, send email** (safely if you design permissions).

---

### Day 49 of Learning AI — Multimodal models

**Hook:** More than text in, text out.

1. **Vision-language** models take **images + text** (describe, OCR, chart QA).
2. **Audio** models transcribe, translate, speak.
3. **Takeaway:** Product UX will increasingly mix **modalities**.

---

### Day 50 of Learning AI — Fine-tuning vs RAG vs prompts

**Hook:** Pick the cheapest tool that solves the job.

1. **Prompting:** fastest iteration, no weight changes.
2. **RAG:** updates knowledge **without** retraining.
3. **Fine-tuning:** change **behavior/style** or specialize deeply (needs data + compute).
4. **Takeaway:** Most teams: **prompt + RAG first**, fine-tune when needed.

---

### Day 51 of Learning AI — Instruction tuning & chat formats

**Hook:** From “internet autocomplete” to “helpful assistant.”

1. Models are **post-trained** on dialogues showing desired assistant behavior.
2. **Alignment** phases teach **refusal**, **tone**, **format** (policy-dependent).
3. **Takeaway:** Chat products rely on **post-training**, not raw pre-training alone.

---

### Day 52 of Learning AI — RLHF (cartoon version)

**Hook:** Human preferences as reward signal.

1. Humans rank model outputs → train a **reward model**.
2. Use RL to push policy toward **preferred** responses.
3. **Takeaway:** RLHF = one path to **helpful/harmless-ish** assistants (simplified).

---

### Day 53 of Learning AI — Bias & fairness

**Hook:** Models reflect society’s data — flaws included.

1. **Representation bias** in data → skewed outcomes for groups.
2. **Measurement bias** in labels → wrong optimization target.
3. **Takeaway:** Ethics isn’t optional for **real deployments** (hiring, credit, health).

---

### Day 54 of Learning AI — Privacy & PII

**Hook:** Don’t leak secrets into prompts and logs.

1. **PII** in prompts may be stored by vendors → read policies, use enterprise tiers, redact.
2. **Training data risks:** sensitive data shouldn’t end up in fine-tunes unintentionally.
3. **Takeaway:** Treat prompts like **user data** with **retention + access controls.**

---

### Day 55 of Learning AI — Phase 3 recap

**Hook:** You’re now “LLM literate.”

1. LLMs = **token predictors** with **limits** and **failure modes**.
2. **Prompting, RAG, tools, agents** = build real systems.
3. **Safety, bias, privacy** = part of the engineering stack.

---

## Phase 4 — Build, evaluate, ship (Days 56–75)

### Day 56 of Learning AI — APIs & rate limits

**Hook:** Products integrate through HTTP, not Python imports alone.

1. **API keys**, **quotas**, **retries**, **idempotency** for payments/actions.
2. **Streaming** responses for better UX (token-by-token).
3. **Takeaway:** Reliability engineering **starts** at the API boundary.

---

### Day 57 of Learning AI — Latency & UX

**Hook:** Perceived speed beats raw TPS.

1. Stream partial results, show skeletons, **prefetch** where possible.
2. **Caching** similar queries (careful with personalization).
3. **Takeaway:** AI UX = **expectations + feedback** (“thinking…”, sources).

---

### Day 58 of Learning AI — Cost math (tokens × price)

**Hook:** Every word has a price tag at scale.

1. Billing is often **per 1K tokens** input/output — different rates.
2. Long contexts + big outputs → **surprise bills** without caps.
3. **Takeaway:** Instrument **tokens per user/session** early.

---

### Day 59 of Learning AI — Evaluation beyond “vibes”

**Hook:** If you can’t measure it, you can’t improve it.

1. **Golden sets:** curated Q&A with expected properties.
2. **LLM-as-judge** (careful: biases) + human spot checks.
3. **Regression tests** when you change prompts/models.
4. **Takeaway:** Evals are **software tests** for nondeterministic systems.

---

### Day 60 of Learning AI — Benchmarks you’ll hear about

**Hook:** Leaderboards ≠ your app quality.

1. Academic benchmarks (MMLU, GSM8K, etc.) test **broad skills**.
2. **Your** benchmark = tasks **your users** actually do.
3. **Takeaway:** Use public benchmarks for **orientation**, not **ego**.

---

### Day 61 of Learning AI — Open weights vs closed APIs

**Hook:** Rent brain vs own brain.

1. **APIs:** fast start, managed scaling, less control, ongoing cost.
2. **Open weights:** self-host, customize, compliance control, ops burden.
3. **Takeaway:** Choose based on **privacy, cost, latency, team skills.**

---

### Day 62 of Learning AI — Hugging Face ecosystem (map)

**Hook:** GitHub-meets-models.

1. **Model cards**, **datasets**, **spaces** (demos).
2. Great for **discovery** and fine-tuning workflows.
3. **Takeaway:** Default place many **open models** live.

---

### Day 63 of Learning AI — Python notebooks vs production

**Hook:** Prototype ≠ ship.

1. Notebooks: explore; **production:** typed code, tests, CI, observability.
2. **Takeaway:** Plan the **handoff** from experiment to service.

---

### Day 64 of Learning AI — Observability for AI apps

**Hook:** Log the prompt, log the outcome.

1. Trace **request IDs**, model version, **latency**, token usage, errors.
2. **Redact** secrets/PII in logs.
3. **Takeaway:** Debuggability = **structured logs + eval dashboards.**

---

### Day 65 of Learning AI — Versioning prompts & models

**Hook:** “It worked yesterday” should be answerable.

1. Store prompts in **git** or a **registry**; tag with **model version**.
2. **Takeaway:** Configuration drift is a **production incident** waiting to happen.

---

### Day 66 of Learning AI — Guardrails & content policy

**Hook:** Blocklists aren’t enough; layer defenses.

1. **Input filters**, **output filters**, **tool permissions**, **human review** for edge cases.
2. **Jailbreaks** evolve — plan for **monitoring + updates**.
3. **Takeaway:** Safety is **ongoing**, not a checkbox.

---

### Day 67 of Learning AI — Structured outputs (JSON mode)

**Hook:** Machines talking to machines need schemas.

1. Constrain output to **JSON** / **function args** for reliable parsing.
2. Validate with **schemas** (Zod, pydantic) after generation.
3. **Takeaway:** **Parse, don’t pray** over freeform text in apps.

---

### Day 68 of Learning AI — Speech pipeline: ASR → LLM → TTS

**Hook:** Voice products are three models + glue.

1. **ASR** transcribes; **LLM** reasons; **TTS** speaks.
2. Latency budgets drive **streaming** architectures.
3. **Takeaway:** Voice UX = **end-to-end latency engineering.**

---

### Day 69 of Learning AI — Computer vision in products

**Hook:** From classification to segmentation to OCR.

1. **Classification** (what is it?), **detection** (where?), **segmentation** (which pixels?).
2. **OCR** unlocks documents, receipts, whiteboards.
3. **Takeaway:** Pick the **CV task** that matches the user problem.

---

### Day 70 of Learning AI — Diffusion models (one-slide intuition)

**Hook:** Denoise static into images.

1. Start from noise, **iteratively denoise** guided by text/conditions.
2. Powers many **image generators**; tradeoffs: quality, speed, control.
3. **Takeaway:** Generative media = **new UX** (editing, storyboards, ads).

---

### Day 71 of Learning AI — Recommendation systems primer

**Hook:** Not always “an LLM.”

1. **Collaborative filtering** (users like you), **content-based** (similar items), **hybrids**.
2. Often **classical ML** + ranking + business rules.
3. **Takeaway:** “AI product” ≠ always **generative**.

---

### Day 72 of Learning AI — Anomaly detection

**Hook:** Find the weird needle.

1. Used in **fraud**, **ops**, **manufacturing**, **security**.
2. Often **unsupervised** or **weakly supervised**.
3. **Takeaway:** High value, **messy** real-world labels.

---

### Day 73 of Learning AI — Time series forecasting

**Hook:** The future as a prediction problem.

1. Classical stats + deep models (**LSTMs**, Transformers) compete by domain.
2. **Seasonality**, **trends**, **covariates** matter more than model hype.
3. **Takeaway:** Good baselines first (**ARIMA**, linear), then **go fancy**.

---

### Day 74 of Learning AI — MLOps vs LLMOps

**Hook:** Same discipline, new artifacts.

1. **MLOps:** data pipelines, training jobs, model registry, deployment.
2. **LLMOps:** **prompts**, **RAG indexes**, eval suites, **feedback loops**.
3. **Takeaway:** Ops maturity = **repeatable releases** + **monitoring**.

---

### Day 75 of Learning AI — Phase 4 recap

**Hook:** From model to **product system**.

1. APIs, cost, latency, evals, observability, versioning.
2. Multimodal and classic ML **still** run the world alongside LLMs.
3. Next: **stretch topics + mindset** for long-term learning.

---

## Phase 5 — Stretch topics & literacy (Days 76–92)

### Day 76 of Learning AI — Mixture of Experts (MoE)

**Hook:** Not every parameter runs every token.

1. **Sparse activation:** only **some experts** compute per token → more capacity, similar cost.
2. Used in some **large** models for efficiency.
3. **Takeaway:** “Parameter count” ≠ “FLOPs per token.”

---

### Day 77 of Learning AI — Long context techniques (very high level)

**Hook:** Fitting more book in the window.

1. **Position encodings**, **approximate attention**, **memory modules** — active research area.
2. Products may combine **summarization + RAG** instead of infinite context.
3. **Takeaway:** Context limits are **engineering + research** moving targets.

---

### Day 78 of Learning AI — Reasoning models (o1-style intuition)

**Hook:** More compute at inference time for harder problems.

1. Some systems spend **extra thinking tokens** before answering.
2. Tradeoff: **quality vs latency/cost**.
3. **Takeaway:** “Smarter” can mean **different inference**, not only bigger training.

---

### Day 79 of Learning AI — Knowledge distillation

**Hook:** Teacher compresses into student.

1. Train a **smaller** model to mimic a **larger** one’s outputs.
2. Goal: **speed/cost** with acceptable quality.
3. **Takeaway:** Common path for **on-device** and **high-QPS** APIs.

---

### Day 80 of Learning AI — Synthetic data

**Hook:** Models training on model outputs — carefully.

1. Can **augment** rare scenarios; risk **model collapse** if unchecked.
2. **Human filtering** and **diversity** matter.
3. **Takeaway:** Powerful lever, **quality control** is everything.

---

### Day 81 of Learning AI — Active learning

**Hook:** Label the examples that teach the most.

1. Model surfaces **uncertain** cases for humans to label.
2. **Takeaway:** Smarter data collection beats **random labeling** spend.

---

### Day 82 of Learning AI — Catastrophic forgetting

**Hook:** New task wipes old skills.

1. Sequential fine-tuning can **erase** prior capabilities.
2. **Mitigations:** replay buffers, elastic weight consolidation, multi-task training (concepts).
3. **Takeaway:** **Lifelong learning** is still hard.

---

### Day 83 of Learning AI — Federated learning (idea)

**Hook:** Train without centralizing raw user data.

1. Devices compute **local updates**; server **aggregates** (federated averaging).
2. Used in **mobile keyboards**, some health settings (with constraints).
3. **Takeaway:** Privacy-preserving ML is a **systems + crypto + ML** story.

---

### Day 84 of Learning AI — Explainability vs performance

**Hook:** Sometimes the accurate model is a “black box.”

1. **SHAP, LIME, attention maps** — useful, imperfect.
2. High-stakes domains may need **interpretable models** or **human workflows**.
3. **Takeaway:** Explainability is **stakeholder-dependent**, not solved.

---

### Day 85 of Learning AI — Causal vs correlational thinking

**Hook:** ML finds correlation; decisions want causation.

1. “Ice cream sales ↑ with drownings” — **confounder** (summer).
2. **Causal inference** asks **what if we intervene?**
3. **Takeaway:** For policy/business, pair ML with **experiment design (A/B tests).**

---

### Day 86 of Learning AI — AI safety (overview, not politics)

**Hook:** Misuse, accidents, and robustness.

1. **Misuse:** deepfakes, scams, bioweapons info — **governance + detection** topics.
2. **Accidents:** autonomous systems failing edge cases.
3. **Robustness:** adversarial inputs fool models.
4. **Takeaway:** Builders should think **threat model** like security engineers.

---

### Day 87 of Learning AI — Adversarial examples (intuition)

**Hook:** Pixel changes humans miss, models break.

1. Small crafted perturbations → **wrong class** with high confidence.
2. **Defenses** exist; arms race continues.
3. **Takeaway:** **Don’t assume** vision models are human-robust.

---

### Day 88 of Learning AI — Copyright & training data

**Hook:** Legal and ethical frontier.

1. Debates on **fair use**, **opt-out**, **licensing** for training corpora.
2. **Takeaway:** If you build, know **vendor terms** and **your risk tolerance.**

---

### Day 89 of Learning AI — Energy & sustainability

**Hook:** Big models use serious power.

1. **Datacenter energy**, **water cooling**, **carbon** — growing scrutiny.
2. **Efficiency** (better algorithms, hardware, smaller models) matters.
3. **Takeaway:** Sustainability is **infrastructure + model choice.**

---

### Day 90 of Learning AI — Geopolitics & chips (map awareness)

**Hook:** AI is industrial policy now.

1. **GPU supply chains**, export controls, national strategies.
2. Affects **who can train frontier models** and at what cost.
3. **Takeaway:** Context for **news headlines**, not day-one coding.

---

### Day 91 of Learning AI — Reading papers without drowning

**Hook:** Skim like a pro.

1. Read **abstract**, **figures**, **conclusion** first; then methods if needed.
2. Use **arXiv** + **YouTube summaries** + **author threads**.
3. **Takeaway:** Goal is **mental map**, not memorizing every equation.

---

### Day 92 of Learning AI — Careers in AI (sampler)

**Hook:** Many doors, one theme — data + systems + product.

1. **ML engineer**, **research scientist**, **data scientist**, **AI PM**, **applied scientist**, **MLOps**.
2. **Skills:** coding, probability, linear algebra (grow over time), **communication**.
3. **Takeaway:** **Projects + storytelling** beat passive courses alone.

---

## Phase 6 — Integration & Day 100 (Days 93–100)

### Day 93 of Learning AI — Capstone project ideas (beginner)

**Hook:** Build one small thing end-to-end.

1. **RAG** on your notes/PDFs with a simple UI.
2. **Classifier** on a public dataset (Kaggle starter).
3. **Prompt + API** micro-app (todo from natural language).
4. **Takeaway:** **Shipping** teaches what tutorials skip.

---

### Day 94 of Learning AI — Communities to follow

**Hook:** You’re not learning alone.

1. **Local meetups**, **Discord servers**, **X/LinkedIn** practitioners (curate carefully).
2. **Open-source** repos to read: small ones first.
3. **Takeaway:** **Consistency + community** beats sporadic binge-learning.

---

### Day 95 of Learning AI — How to stay current without anxiety

**Hook:** Weekly rhythm beats FOMO firehose.

1. Pick **2–3** trusted sources; scan **weekly**, not hourly.
2. **Implement** one idea per week when possible.
3. **Takeaway:** **Depth** on fundamentals ages better than **hype chasing.**

---

### Day 96 of Learning AI — Ethics case study frame

**Hook:** Ask these five questions for any AI feature.

1. Who **benefits**? Who is **harmed**?
2. What **data** is used, with what **consent**?
3. What **failure modes** exist? What’s the **fallback**?
4. Can users **appeal** wrong decisions?
5. **Takeaway:** Ethics = **product design questions**, not only philosophy.

---

### Day 97 of Learning AI — Debugging AI systems

**Hook:** When the model is “fine” but the product is broken.

1. Check **data pipeline**, **prompt changes**, **tool errors**, **retrieval quality**.
2. **Reproduce** with minimal example; **bisect** changes.
3. **Takeaway:** Treat bugs as **system bugs**, not “the AI is random.”

---

### Day 98 of Learning AI — Your personal syllabus after Day 100

**Hook:** Three tracks — pick based on goal.

1. **Builder track:** APIs, RAG, evals, TypeScript/Python services.
2. **Research track:** math refresh, papers, reproduce small results.
3. **Product track:** UX, metrics, compliance, GTM with AI features.
4. **Takeaway:** **Specialize**; you can’t max all three at once.

---

### Day 99 of Learning AI — Full journey recap

**Hook:** From “what is AI?” to systems thinking.

1. **ML basics** → **deep learning** → **Transformers** → **LLMs** → **apps** → **responsibility**.
2. You can now **read launch posts** and **docs** with a structured mental model.
3. **Takeaway:** **Teach someone else** — the best compression algorithm is **explaining**.

---

### Day 100 of Learning AI — Graduation day 🎉

**Hook:** Day 100 isn’t the end — it’s the unlock.

1. You completed a **serious literacy arc** most people never systematize.
2. **Next:** one **portfolio project**, one **study group**, or one **course deep dive** — your pick.
3. **Optional ritual:** rewrite **your own** “AI in 10 bullets” carousel — your words, your metaphors.
4. **Thank yourself:** showing up for **100 days** is the real skill.

---

## Quick reference — calendar anchor

| Phase | Days | Theme |
|-------|------|--------|
| 1 | 1–14 | What AI is, data, ML types, train/test |
| 2 | 15–35 | Neural nets, deep learning, Transformers |
| 3 | 36–55 | LLMs, prompting, RAG, agents, safety basics |
| 4 | 56–75 | Shipping, evals, ops, multimodal, classic ML |
| 5 | 76–92 | MoE, reasoning, distillation, policy, careers |
| 6 | 93–100 | Projects, community, ethics, recap, graduation |

---

*Document version: 1.0 — aligned to **Day 1 = March 21, 2026**. Adjust dates if your real Day 1 shifts; keep day numbers for the carousel series.*
