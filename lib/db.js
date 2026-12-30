
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const file = path.join(
  process.cwd(),
  "database",
  "database.json"
);

const {
  GITHUB_TOKEN,
  GITHUB_OWNER,
  GITHUB_REPO,
  GITHUB_BRANCH = "main",
  GITHUB_FILE_PATH = "database/database.json",
} = process.env;

const API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE_PATH}`;

const headers = {
  Accept: "application/vnd.github+json",
  Authorization: `Bearer ${GITHUB_TOKEN}`,
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};

export const db = {
  data: {
    users: [],
  },

  sha: null,

  async load() {
    try {
      if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO) {
        throw new Error("GitHub configuration belum lengkap");
      }

      const response = await fetch(
        `${API}?ref=${encodeURIComponent(GITHUB_BRANCH)}`,
        { headers }
      );

      if (response.status === 404) {
        console.log("[GitHub DB] Database belum tersedia.");

        if (fs.existsSync(file)) {
          this.data = JSON.parse(
            fs.readFileSync(file, "utf-8")
          );
        }

        return;
      }

      if (!response.ok) {
        throw new Error(
          `GitHub API error: ${response.status} ${await response.text()}`
        );
      }

      const result = await response.json();

      this.sha = result.sha;

      const content = Buffer.from(
        result.content.replace(/\n/g, ""),
        "base64"
      ).toString("utf-8");

      this.data = JSON.parse(content);

      if (!Array.isArray(this.data.users)) {
        this.data.users = [];
      }

      fs.mkdirSync(path.dirname(file), {
        recursive: true,
      });

      fs.writeFileSync(
        file,
        JSON.stringify(this.data, null, 2)
      );

      console.log("[GitHub DB] Database berhasil dimuat.");

    } catch (error) {
      console.error("[GitHub DB] Load error:", error.message);
      throw error;
    }
  },

  async save() {
    try {
      fs.mkdirSync(path.dirname(file), {
        recursive: true,
      });

      const content = JSON.stringify(this.data, null, 2);

      fs.writeFileSync(file, content);

      const body = {
        message: "Update database.json",
        content: Buffer.from(content).toString("base64"),
        branch: GITHUB_BRANCH,
      };

      if (this.sha) {
        body.sha = this.sha;
      }

      const response = await fetch(API, {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || `GitHub API error: ${response.status}`
        );
      }

      this.sha = result.content.sha;

      console.log("[GitHub DB] Database berhasil disimpan.");

      return result;

    } catch (error) {
      console.error("[GitHub DB] Save error:", error.message);
      throw error;
    }
  },
};

// Initialize database
await db.load();
