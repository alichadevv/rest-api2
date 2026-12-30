import dotenv from "dotenv";
dotenv.config();

const {
  GITHUB_TOKEN,
  GITHUB_OWNER,
  GITHUB_REPO,
  GITHUB_BRANCH = "main",
  GITHUB_FILE_PATH2 = "database/report.json"
} = process.env;

export async function getGitHubFile(filePath) {
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE_PATH2}`;

  const response = await fetch(
    `${url}?ref=${encodeURIComponent(GITHUB_BRANCH)}`,
    {
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }
  );

  if (response.status === 404) {
    return {
      content: null,
      sha: null,
    };
  }

  if (!response.ok) {
    throw new Error(`GitHub GET error: ${response.status}`);
  }

  const result = await response.json();

  return {
    content: Buffer.from(result.content, "base64").toString("utf8"),
    sha: result.sha,
  };
}

export async function saveGitHubFile(filePath, content, sha = null) {
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE_PATH2}`;

  const body = {
    message: `Update ${GITHUB_FILE_PATH2}`,
    content: Buffer.from(content).toString("base64"),
    branch: GITHUB_BRANCH,
  };

  if (sha) body.sha = sha;

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "GitHub save failed");
  }

  return result;
}
