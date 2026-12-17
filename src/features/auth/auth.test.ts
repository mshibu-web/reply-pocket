import { describe, expect, test } from "vitest";
import { toAuthErrorMessage } from "./auth-error";
import { loginSchema, signupSchema } from "./schema";

const valid = { email: "user@example.com", password: "dummy-pass" };

describe("入力の検証", () => {
  test("メールアドレスの前後の空白だけを除き、パスワードの空白は残す", () => {
    expect(
      signupSchema.parse({ email: " user@example.com ", password: " 1234567 " }),
    ).toEqual({ email: "user@example.com", password: " 1234567 " });
  });

  test.each([
    ["メールが空", { email: "" }],
    ["メールの形式の誤り", { email: "user" }],
    ["メールの項目なし", { email: null }],
    ["パスワードが7文字", { password: "1234567" }],
    ["パスワードが73バイト", { password: "a".repeat(73) }],
    ["全角で72バイトを超える", { password: "あ".repeat(25) }],
  ])("登録：%s を拒否する", (_name, invalid) => {
    expect(signupSchema.safeParse({ ...valid, ...invalid }).success).toBe(false);
  });

  test("ログインでは、パスワードの長さの条件を示さない", () => {
    expect(loginSchema.safeParse({ ...valid, password: "a" }).success).toBe(true);
  });
});

test("未知のエラーでも、日本語の文言を返す", () => {
  expect(toAuthErrorMessage(undefined)).toContain("時間をおいて");
  expect(toAuthErrorMessage("invalid_credentials")).toContain("または");
});
