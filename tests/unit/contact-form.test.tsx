import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "@/components/contact-form";

vi.mock("react-google-recaptcha", () => ({
  default: ({ onChange }: { onChange: (token: string | null) => void }) => <>
    <button type="button" onClick={() => onChange("captcha-token")}>Tick reCAPTCHA</button>
    <button type="button" onClick={() => onChange(null)}>Expire reCAPTCHA</button>
  </>,
}));

const fetchMock = vi.fn<typeof fetch>();
const alertMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => Response.json({ message: "ok" }));
  alertMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("alert", alertMock);
  vi.spyOn(console, "log").mockImplementation(() => {});
});

const answers = {
  firstName: "Ada",
  lastName: "Reader",
  email: "ada@example.com",
  subject: "A question",
  message: "Where can I find the Sigma series?",
};

function renderForm() {
  const { container } = render(<ContactForm />);
  const [firstName, lastName, subject] = container.querySelectorAll<HTMLInputElement>('input[type="text"]');
  return {
    form: container.querySelector("form")!,
    fields: {
      firstName,
      lastName,
      subject,
      email: container.querySelector<HTMLInputElement>('input[type="email"]')!,
      message: container.querySelector("textarea")!,
    },
    thanks: screen.getByText("Thank you. Your message has been sent."),
  };
}

function fillIn({ fields }: ReturnType<typeof renderForm>, changes: Partial<typeof answers> = {}) {
  for (const [name, value] of Object.entries({ ...answers, ...changes })) {
    fireEvent.change(fields[name as keyof typeof answers], { target: { value } });
  }
  fireEvent.click(screen.getByText("Tick reCAPTCHA"));
}

describe("ContactForm", () => {
  it("sends the message to the API, then thanks the visitor", async () => {
    const form = renderForm();
    fillIn(form);
    expect(form.thanks).toHaveClass("hidden");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => expect(form.thanks).not.toHaveClass("hidden"));
    expect(form.form).toHaveClass("hidden");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [address, request] = fetchMock.mock.calls[0];
    expect(address).toBe("https://api.alpha2omega.nz/contactus");
    expect(request).toMatchObject({ method: "POST", mode: "cors" });
    expect(JSON.parse(request!.body as string)).toEqual({ ...answers, recaptcha: "captcha-token" });
  });

  it("makes the browser insist on every field", () => {
    for (const field of Object.values(renderForm().fields)) {
      expect(field).toBeRequired();
    }
  });

  it("can't be sent until reCAPTCHA is ticked, or after the tick runs out", () => {
    renderForm();
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();

    fireEvent.click(screen.getByText("Tick reCAPTCHA"));
    expect(send).toBeEnabled();

    fireEvent.click(screen.getByText("Expire reCAPTCHA"));
    expect(send).toBeDisabled();
  });

  it.each<[string, Partial<typeof answers>]>([
    ["no first name", { firstName: "" }],
    ["a first name that is too long", { firstName: "a".repeat(257) }],
    ["no last name", { lastName: "" }],
    ["a last name that is too long", { lastName: "a".repeat(257) }],
    ["no email address", { email: "" }],
    ["an email address that is too long", { email: `${"a".repeat(250)}@example.com` }],
    ["no subject", { subject: "" }],
    ["a subject over 1024 characters", { subject: "a".repeat(1025) }],
    ["no message", { message: "" }],
    ["a message over 1024 characters", { message: "a".repeat(1025) }],
  ])("doesn't send a message with %s", (_, changes) => {
    const form = renderForm();
    fillIn(form, changes);
    fireEvent.submit(form.form);

    expect(alertMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(form.thanks).toHaveClass("hidden");
  });

  it("stops a second click while the message is being sent", async () => {
    let finish!: (response: Response) => void;
    fetchMock.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const form = renderForm();
    fillIn(form);
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(screen.getByRole("button", { name: "Sending..." })).toBeDisabled();
    finish(Response.json({}));
    await waitFor(() => expect(form.thanks).not.toHaveClass("hidden"));
  });

  // Known faults, fixed in the next pull request.
  it.todo("tells the visitor when the API answers with an error");
  it.todo("tells the visitor when the API can't be reached, and lets them try again");
  it.todo("can be sent again after a field was refused");
});
