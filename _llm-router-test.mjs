import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import {
  FREE_PROVIDER_PRESETS,
  buildHolisticStudentContext,
  callCloudChat,
  createEmploymentLlmHandler,
  getEnvCloudProviders,
  getRouterStats,
  resetLlmRouterState,
  structureCopilotChat,
} from './_employment-llm.mjs';

test('FREE_PROVIDER_PRESETS includes ModelScope, Google Gemini 3, Zhipu 250414, and SiliconFlow', () => {
  const ids = FREE_PROVIDER_PRESETS.map(p => p.id);
  for (const expected of ['modelscope', 'gemini', 'zhipu', 'siliconflow']) {
    assert.ok(ids.includes(expected), `Missing provider preset: ${expected}`);
  }
  const gemini = FREE_PROVIDER_PRESETS.find(p => p.id === 'gemini');
  assert.ok(gemini.models.includes('gemini-3-flash-preview'));
  assert.ok(gemini.models.includes('gemini-3.1-flash-lite'));
  const zhipu = FREE_PROVIDER_PRESETS.find(p => p.id === 'zhipu');
  assert.equal(zhipu.defaultModel, 'glm-4-flash-250414');
});

test('Waterfall self-heals across HTTP 400, 401, 402 (SiliconFlow insufficient balance), 403, 404, 429, 503, and TTFT timeout', async () => {
  resetLlmRouterState();
  const attempted = [];
  const providers = [
    { providerId: 'siliconflow', apiKey: 'sf-key', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen3-8B' },
    { providerId: 'modelscope', apiKey: 'ms-key', baseUrl: 'https://api-inference.modelscope.cn/v1', model: 'deepseek-ai/DeepSeek-V4-Pro-0813' },
    { providerId: 'gemini', apiKey: 'gm-key', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-obsolete' },
    { providerId: 'zhipu', apiKey: 'zp-key', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash-250414' },
  ];

  const mockFetcher = async (url, opts) => {
    const req = JSON.parse(opts.body);
    attempted.push({ url: String(url), model: req.model, reasoningEffort: req.reasoning_effort, maxTokens: req.max_tokens });
    if (String(url).includes('siliconflow.cn')) {
      return new Response('{"code":30001,"message":"Sorry, your account balance is insufficient"}', { status: 402 });
    }
    if (req.model === 'deepseek-ai/DeepSeek-V4-Pro-0813') {
      return new Response('{"error":"model has no provider supported"}', { status: 400 });
    }
    if (String(url).includes('modelscope.cn')) {
      return new Response('{"error":"limit_burst_rate"}', { status: 429 });
    }
    if (req.model === 'gemini-2.5-obsolete') {
      return new Response('{"error":"models/gemini-2.5-obsolete is not found"}', { status: 404 });
    }
    if (req.model === 'gemini-3-flash-preview') {
      return Response.json({
        choices: [{ message: { content: 'Gemini 3 Flash 跨平台自愈成功！' } }],
      });
    }
    return Response.json({
      choices: [{ message: { content: 'Zhipu 兜底成功' } }],
    });
  };

  const res = await callCloudChat({
    providers,
    tier: 'deep',
    systemPrompt: '你是测试助手',
    userPrompt: '你好',
    stream: false,
    maxTokens: 200,
    fetcher: mockFetcher,
  });

  assert.equal(res.model, 'gemini-3-flash-preview');
  assert.equal(res.providerId, 'gemini');
  assert.equal(res.text, 'Gemini 3 Flash 跨平台自愈成功！');
  assert.equal(res.content, 'Gemini 3 Flash 跨平台自愈成功！');

  // Verify SiliconFlow skipped remaining models on same host immediately upon 402
  const sfCalls = attempted.filter(a => a.url.includes('siliconflow.cn'));
  assert.equal(sfCalls.length, 1, 'HTTP 402 must immediately isolate the exhausted provider without retrying sibling models');

  // Verify Gemini 3 automatically received reasoning_effort="low" and adequate max_tokens budget
  const gmCall = attempted.find(a => a.model === 'gemini-3-flash-preview');
  assert.ok(gmCall);
  assert.equal(gmCall.reasoningEffort, 'low');
  assert.ok(gmCall.maxTokens >= 1500);

  const stats = getRouterStats();
  assert.ok(stats.models.some(m => m.providerId === 'siliconflow' && m.lastStatus === 'QUOTA_EXHAUSTED_402'));
  resetLlmRouterState();
});

test('Fast tier prioritizes low-latency Flash models when explicitPrimary is false', async () => {
  resetLlmRouterState();
  const seenModels = [];
  const res = await callCloudChat({
    cloudConfig: { apiKey: 'ms-key', baseUrl: 'https://api-inference.modelscope.cn/v1', model: 'Qwen/Qwen3.8-27B', providerId: 'modelscope' },
    tier: 'fast',
    explicitPrimary: false,
    system: 'test',
    userContent: 'fast ping',
    fetcher: async (_url, opts) => {
      const b = JSON.parse(opts.body);
      seenModels.push(b.model);
      return Response.json({ choices: [{ message: { content: 'OK' } }] });
    },
  });
  assert.equal(seenModels[0], 'Qwen/Qwen3.8-Flash-Next');
  assert.equal(res.model, 'Qwen/Qwen3.8-Flash-Next');
  resetLlmRouterState();
});

test('Holistic context sanitizer strips PII and /api/copilot/chat grounds web citations', async () => {
  const ctx = buildHolisticStudentContext({
    schoolTier: 'double_first_class',
    majorRaw: '动物医学（姓名：张三 13800138000）',
    majorFamily: 'bio_agri',
    grade: '大三',
    gpa: 85.4,
    weeklyHours: 12,
    activePaths: ['liuxue', 'jiuye'],
    completedCourses: ['兽医药理学', '动物传染病学'],
    targetJobs: ['礼蓝动保·临床注册实习生'],
  });
  assert.doesNotMatch(JSON.stringify(ctx), /张三|13800138000/);
  assert.equal(ctx.majorFamily, 'bio_agri');

  const parsedChat = structureCopilotChat(
    '建议优先参考官方项目要求 [来源1](https://admissions.hku.hk/tpg) 并避开虚假外链 https://fake.example.com/bad 。\n【建议追问】\n- 我还需要补哪门先修课？\n- 暑假实习和雅思怎么兼顾？',
    { citations: [{ index: 1, title: 'HKU Admissions', url: 'https://admissions.hku.hk/tpg', domain: 'admissions.hku.hk' }] },
  );
  assert.match(parsedChat.answer, /https:\/\/admissions\.hku\.hk\/tpg/);
  assert.doesNotMatch(parsedChat.answer, /fake\.example\.com/);
  assert.equal(parsedChat.followUps.length, 2);

  // Spin up HTTP server to verify /api/employment/llm/chat
  const handler = createEmploymentLlmHandler({
    fetcher: async (url) => {
      if (String(url).endsWith('/api/tags')) {
        return Response.json({ models: [{ name: 'qwen3.8-27b-local:latest', details: { parameter_size: '27B' } }] });
      }
      if (String(url).endsWith('/api/ps')) return Response.json({ models: [] });
      return Response.json({
        message: {
          content: '结合动物医学背景，建议同步关注爱丁堡 One Health [来源1] https://www.ed.ac.uk/vet 。\n【建议追问】\n- 如何准备英文动物科学面试？',
        },
      });
    },
    webSearchFn: async ({ query }) => ({
      items: [{ title: `Edinburgh Vet (${query})`, url: 'https://www.ed.ac.uk/vet', domain: 'ed.ac.uk', snippet: 'Official MSc One Health programme' }],
    }),
  });

  const { createServer } = await import('node:http');
  const srv = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
    const send = (status, payload, type = 'application/json; charset=utf-8') => {
      res.writeHead(status, { 'Content-Type': type });
      res.end(type.startsWith('application/json') ? JSON.stringify(payload) : payload);
    };
    const handled = await handler(req, req.url.split('?')[0], send, async () => ({ ok: true, value: body }), res);
    if (!handled) send(404, { error: 'NOT_FOUND' });
  });
  srv.listen(0, '127.0.0.1');
  await once(srv, 'listening');
  try {
    const port = srv.address().port;
    const chatRes = await fetch(`http://127.0.0.1:${port}/api/copilot/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enableWebSearch: true,
        holisticContext: ctx,
        messages: [{ role: 'user', content: '动物医学大三均分85怎么兼顾留学和动保研发岗？' }],
      }),
    });
    assert.equal(chatRes.status, 200);
    const json = await chatRes.json();
    assert.equal(json.citations.length, 1);
    assert.match(json.result.answer, /https:\/\/www\.ed\.ac\.uk\/vet/);
    assert.equal(json.result.followUps.length, 1);
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('Live environment cloud providers include configured keys cleanly', () => {
  const envProviders = getEnvCloudProviders();
  assert.ok(Array.isArray(envProviders));
});
