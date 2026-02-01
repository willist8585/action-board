import fs from "node:fs/promises";
import path from "node:path";
import formData from "form-data";
import Mailgun from "mailgun.js";

const MAILGUN_API_KEY = process.env.MAILGUN_API_KEY;
const MAILGUN_DOMAIN: string = process.env.MAILGUN_DOMAIN ?? "";

// Mailgunが設定されていない場合は警告だけ出してスキップ
const isMailgunConfigured = MAILGUN_API_KEY && MAILGUN_DOMAIN;

if (!isMailgunConfigured) {
  console.warn("Mailgun is not configured. Email sending will be disabled.");
}

const mailgun = isMailgunConfigured ? new Mailgun(formData) : null;
const mg = mailgun?.client({
  username: "api",
  key: MAILGUN_API_KEY!,
  url: process.env.MAILGUN_API_BASE_URL || "https://api.mailgun.net",
}) ?? null;

export async function sendMail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!mg) {
    console.warn("Mailgun not configured. Skipping email to:", to);
    return;
  }

  await mg.messages
    .create(MAILGUN_DOMAIN, {
      from: `"チームみらい" <noreply@${MAILGUN_DOMAIN}>`,
      to,
      subject,
      html,
    })
    .then((msg) => {
      console.log("Mailgun response:", msg);
    })
    .catch((err) => {
      console.error("Mailgun error:", err);
      throw err;
    });
}

export async function sendWelcomeMail(to: string) {
  if (!mg) {
    console.warn("Mailgun not configured. Skipping welcome email to:", to);
    return;
  }

  let html = "";
  try {
    const templatePath = path.join(process.cwd(), "public/welcome.html");
    html = await fs.readFile(templatePath, "utf8");
  } catch (error) {
    console.error(
      "ウェルカムメールテンプレートの読み込みに失敗しました:",
      error,
    );
    throw new Error("メールテンプレートが見つかりません");
  }

  await sendMail({
    to,
    subject:
      "「チームみらい」アクションボードに登録いただきありがとうございます",
    html,
  });
}
