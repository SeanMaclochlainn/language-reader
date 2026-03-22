import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startProviderRedirect } from "./startProviderRedirect";

describe("startProviderRedirect", () => {
  let submitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    document.body.innerHTML = "";
    document.cookie = "csrftoken=test-csrf-token";
    submitSpy = vi
      .spyOn(HTMLFormElement.prototype, "submit")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    submitSpy.mockRestore();
  });

  it("submits a browser form post to the allauth provider redirect endpoint", () => {
    startProviderRedirect("google");

    const form = document.querySelector("form");
    if (!form) {
      throw new Error("Expected provider redirect form to exist");
    }

    expect(submitSpy).toHaveBeenCalled();
    expect(form.outerHTML.replace(/></g, ">\n<")).toBe(
      [
        '<form method="POST" action="http://localhost:3000/api/_allauth/browser/v1/auth/provider/redirect" style="display: none;">',
        '<input type="hidden" name="provider" value="google">',
        '<input type="hidden" name="process" value="login">',
        '<input type="hidden" name="callback_url" value="http://localhost:3000/auth/provider/callback">',
        '<input type="hidden" name="csrfmiddlewaretoken" value="test-csrf-token">',
        "</form>",
      ].join("\n"),
    );
  });
});
