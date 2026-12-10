#!/usr/bin/env node

const INDEXNOW_KEY = '9a4c8e12b5d74018b3f0e219c6a4d812';
const HOST = 'certart.sagarithm.me';
const BASE_URL = `https://${HOST}`;

const URL_LIST = [
  `${BASE_URL}/`,
  `${BASE_URL}/studio`,
  `${BASE_URL}/about`,
  `${BASE_URL}/contact`,
  `${BASE_URL}/faq`,
  `${BASE_URL}/llms.txt`,
  `${BASE_URL}/llms-full.txt`,
  `${BASE_URL}/privacy`,
  `${BASE_URL}/terms`,
];

async function submitIndexNow() {
  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
    urlList: URL_LIST,
  };

  console.log(`Submitting ${URL_LIST.length} URLs for ${HOST} via IndexNow...`);

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`IndexNow failed (${response.status}): ${body}`);
  }

  console.log(`IndexNow accepted (${response.status} ${response.statusText}).`);
}

submitIndexNow().catch((err) => {
  console.error(err);
  process.exit(1);
});
