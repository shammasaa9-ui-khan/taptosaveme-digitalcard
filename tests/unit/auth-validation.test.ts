import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/features/authentication/schemas";
import {
  getSafeRedirectPath,
  resolveAuthorizedRedirect,
} from "@/lib/auth/redirects";

describe("Authentication schemas", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "ayesha@taptosaveme.com",
        password: "Password123",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "123",
      }).success
    ).toBe(false);
  });

  it("validates registration full name, email, and strong password", () => {
    expect(
      registerSchema.safeParse({
        fullName: "Ayesha Perera",
        email: "ayesha@taptosaveme.com",
        password: "Password123",
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        fullName: "A",
        email: "ayesha@taptosaveme.com",
        password: "onlyletters",
      }).success
    ).toBe(false);
  });

  it("validates forgot password email and matching reset passwords", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "ayesha@taptosaveme.com" }).success
    ).toBe(true);

    expect(
      resetPasswordSchema.safeParse({
        password: "Password123",
        confirmPassword: "Password123",
      }).success
    ).toBe(true);

    const mismatch = resetPasswordSchema.safeParse({
      password: "Password123",
      confirmPassword: "Different123",
    });
    expect(mismatch.success).toBe(false);
  });
});

describe("Open-redirect & role-based redirect protection", () => {
  it("blocks external, protocol-relative, backslash, and auth-loop redirects", () => {
    expect(getSafeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
    expect(getSafeRedirectPath("/login")).toBe("/dashboard");
    expect(getSafeRedirectPath("/register")).toBe("/dashboard");
    expect(getSafeRedirectPath("/dashboard/my-card?tab=design")).toBe(
      "/dashboard/my-card?tab=design"
    );
  });

  it("enforces authorized role routes on post-login redirects", () => {
    expect(resolveAuthorizedRedirect("customer", "/dashboard/profile")).toBe(
      "/dashboard/profile"
    );
    expect(resolveAuthorizedRedirect("customer", "/admin")).toBe("/dashboard");
    expect(resolveAuthorizedRedirect("customer", "/super-admin")).toBe(
      "/dashboard"
    );

    expect(resolveAuthorizedRedirect("admin", "/admin/customers")).toBe(
      "/admin/customers"
    );
    expect(resolveAuthorizedRedirect("admin", "/super-admin")).toBe("/admin");
    expect(resolveAuthorizedRedirect("admin", "/dashboard")).toBe("/admin");

    expect(resolveAuthorizedRedirect("super_admin", "/super-admin/staff")).toBe(
      "/super-admin/staff"
    );
    expect(resolveAuthorizedRedirect("super_admin", "/admin/digital-cards")).toBe(
      "/admin/digital-cards"
    );
    expect(resolveAuthorizedRedirect("super_admin", "//evil.com")).toBe(
      "/super-admin"
    );
  });
});
