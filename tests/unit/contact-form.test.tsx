// @vitest-environment-options { "url": "https://alpha2omega.nz/contact" }
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "@/components/contact-form";

const recaptcha = vi.hoisted(() => ({ reset: vi.fn() }));

vi.mock("react-google-recaptcha", async () => {
  const { useImperativeHandle } = await import("react");
  return {
    default: function FakeRecaptcha({ ref, onChange }: { ref: React.Ref<typeof recaptcha>, onChange: (token: string | null) => void }) {
      useImperativeHandle(ref, () => recaptcha);
      return <>
        <button type="button" onClick={() => onChange("captcha-token")}>Tick reCAPTCHA</button>
        <button type="button" onClick={() => onChange(null)}>Expire reCAPTCHA</button>
      </>;
    },
  };
});

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  recaptcha.reset.mockReset();
  fetchMock.mockReset().mockImplementation(async () => Response.json({ message: "ok" }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const answers = {
  firstName: "Ada",
  lastName: "Reader",
  email: "ada@example.com",
  subject: "A question",
  message: "Where can I find the Sigma series?",
};

const labels = {
  firstName: "First Name",
  lastName: "Last Name",
  email: /^Email Address/,
  subject: /^Subject/,
  message: /^Message/,
};

const field = (name: keyof typeof answers) => screen.getByLabelText<HTMLInputElement>(labels[name]);
const names = Object.keys(answers) as Array<keyof typeof answers>;

function renderForm() {
  const { container } = render(<ContactForm />);
  return container.querySelector("form")!;
}

const thanks = "Thank you. Your message has been sent.";

const setField = (name: keyof typeof answers, value: string) =>
  fireEvent.change(field(name), { target: { value } });

function fillIn(changes: Partial<typeof answers> = {}) {
  for (const [name, value] of Object.entries({ ...answers, ...changes })) {
    setField(name as keyof typeof answers, value);
  }
  fireEvent.click(screen.getByText("Tick reCAPTCHA"));
}

describe("ContactForm", () => {
  it("sends the message to the API, then thanks the visitor", async () => {
    const form = renderForm();
    fillIn();
    expect(screen.queryByText(thanks)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(thanks)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(thanks);
    expect(form).toHaveClass("hidden");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [address, request] = fetchMock.mock.calls[0];
    expect(address).toBe("https://api.alpha2omega.nz/contactus");
    expect(request).toMatchObject({ method: "POST", mode: "cors" });
    expect(JSON.parse(request!.body as string)).toEqual({ ...answers, recaptcha: "captcha-token" });
  });

  it("makes the browser insist on every field, and stop at the longest text that is accepted", () => {
    renderForm();
    for (const name of names) {
      expect(field(name)).toBeRequired();
    }
    expect(names.map(name => field(name).maxLength)).toEqual([256, 256, 256, 1024, 1024]);
    expect(field("email").type).toBe("email");
  });

  it("lets the browser fill in the visitor's name and email address", () => {
    renderForm();
    expect((["firstName", "lastName", "email"] as const).map(name => field(name).autocomplete))
      .toEqual(["given-name", "family-name", "email"]);
  });

  it("counts down the characters that are left for the message", () => {
    renderForm();
    expect(screen.getByText("Characters left: 1024")).toBeInTheDocument();
    fillIn({ message: "a".repeat(1000) });
    expect(screen.getByText("Characters left: 24")).toBeInTheDocument();
    expect(field("message")).toHaveAccessibleDescription("Characters left: 24");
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

  it.each<[string, Partial<typeof answers>, string]>([
    ["no first name", { firstName: "" }, "First Name"],
    ["a first name of only spaces", { firstName: "  " }, "First Name"],
    ["a first name that is too long", { firstName: "a".repeat(257) }, "First Name"],
    ["no last name", { lastName: "" }, "Last Name"],
    ["a last name that is too long", { lastName: "a".repeat(257) }, "Last Name"],
    ["no email address", { email: "" }, "Email Address"],
    ["an email address that is too long", { email: `${"a".repeat(250)}@example.com` }, "Email Address"],
    ["no subject", { subject: "" }, "Subject"],
    ["a subject over 1024 characters", { subject: "a".repeat(1025) }, "Subject"],
    ["no message", { message: "" }, "Message"],
    ["a message over 1024 characters", { message: "a".repeat(1025) }, "Message"],
  ])("refuses %s, says which field it is, and can be sent once that is put right", async (_, changes, name) => {
    const form = renderForm();
    fillIn(changes);
    fireEvent.submit(form);

    expect(screen.getByRole("alert")).toHaveTextContent(`Please enter your ${name}, using no more than`);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText(thanks)).toBeNull();

    for (const [field, value] of Object.entries(answers)) {
      setField(field as keyof typeof answers, value);
    }
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByRole("alert")).toHaveTextContent("");
    expect(await screen.findByText(thanks)).toBeInTheDocument();
  });

  it("accepts a message of exactly 1024 characters", async () => {
    const form = renderForm();
    fillIn({ message: "a".repeat(1024) });
    fireEvent.submit(form);

    expect(await screen.findByText(thanks)).toBeInTheDocument();
  });

  it.each<[string, () => Promise<Response>, string]>([
    ["refuses the details", async () => Response.json({ message: "Bad Request" }, { status: 400 }), "Sorry, your message wasn't sent."],
    ["crashes or times out", async () => Response.json({ message: "Internal Server Error" }, { status: 500 }), "Sorry, your message wasn't sent."],
    ["is too busy", async () => Response.json({ message: "Too Many Requests" }, { status: 429 }), "Sorry, your message wasn't sent."],
    ["gives an error that isn't JSON", async () => new Response("<h1>Bad Gateway</h1>", { status: 502 }), "Sorry, your message wasn't sent."],
    ["can't be reached", async () => { throw new TypeError("Failed to fetch"); }, "Sorry, we couldn't confirm that your message was sent."],
  ])("tells the visitor when the API %s, and lets them try again", async (_, answer, warning) => {
    fetchMock.mockImplementationOnce(answer);
    const form = renderForm();
    fillIn();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(warning));
    expect(screen.queryByText(thanks)).toBeNull();
    expect(form).not.toHaveClass("hidden");
    expect(names.map(name => field(name).value)).toEqual(Object.values(answers));

    // Google accepts a tick only once, so the visitor has to tick the box again.
    expect(recaptcha.reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    fireEvent.click(screen.getByText("Tick reCAPTCHA"));
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(thanks)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("thanks the visitor when the message was accepted, even if the rest of the answer can't be read", async () => {
    fetchMock.mockResolvedValue(new Response("not JSON"));
    const form = renderForm();
    fillIn();
    fireEvent.submit(form);

    expect(await screen.findByText(thanks)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("stops waiting after half a minute", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    renderForm();
    fillIn();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(thanks)).toBeInTheDocument();
    expect(timeout).toHaveBeenCalledExactlyOnceWith(30_000);
    expect(fetchMock.mock.calls[0][1]!.signal).toBe(timeout.mock.results[0].value);
  });

  it("stops a second click while the message is being sent", async () => {
    let finish!: (response: Response) => void;
    fetchMock.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const form = renderForm();
    fillIn();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(screen.getByRole("button", { name: "Sending..." })).toBeDisabled();
    fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    finish(Response.json({}));
    expect(await screen.findByText(thanks)).toBeInTheDocument();
  });
});
