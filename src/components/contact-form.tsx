"use client";
import React, { useEffect, useRef, useState } from 'react'
import ReCAPTCHA from 'react-google-recaptcha'

const endpoint = 'https://api.alpha2omega.nz/contactus'
const maxNameLength = 256;
const maxTextLength = 1024;
const secondsToWait = 30;

// The names that the API expects, with how the form refers to each field and the longest text it takes.
const fields = [
  { name: 'firstName', label: 'First Name', maxLength: maxNameLength },
  { name: 'lastName', label: 'Last Name', maxLength: maxNameLength },
  { name: 'email', label: 'Email Address', maxLength: maxNameLength },
  { name: 'subject', label: 'Subject', maxLength: maxTextLength },
  { name: 'message', label: 'Message', maxLength: maxTextLength },
];

const inputClass = "form-control p-1 bg-white border-2 border-slate-300";
const required = <span className="text-sm">(required)</span>;

const ContactForm = () => {
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptcha, setRecaptcha] = useState<string | null>(null)
  const [messageLength, setMessageLength] = useState(0)
  const [problem, setProblem] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // A visitor can start typing before this script has loaded.
  const messageRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setMessageLength(messageRef.current?.value.length ?? 0), []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!recaptcha || submitting) {
      return;
    }

    const form = new FormData(e.currentTarget);
    const answers = Object.fromEntries(fields.map(({ name }) => [name, String(form.get(name) ?? '')]));

    // The browser already insists on these. This catches what it lets through, such as a name made of spaces.
    const refused = fields.find(({ name, maxLength }) => answers[name].trim().length === 0 || answers[name].length > maxLength);
    if (refused) {
      setProblem(`Please enter your ${refused.label}, using no more than ${refused.maxLength} characters.`);
      return;
    }

    setProblem('');
    setSubmitting(true);
    let response: Response | undefined;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-cache',
        signal: AbortSignal.timeout(secondsToWait * 1000),
        body: JSON.stringify({ ...answers, recaptcha })
      });
    } catch (error) {
      console.error('The API gave no answer that this page could read.', error);
    }
    setSubmitting(false);

    // fetch doesn't treat an error status as a failure, so that has to be checked for here.
    if (response?.ok) {
      setSubmitted(true);
      return;
    }
    setProblem((response
      ? "Sorry, your message wasn't sent."
      : "Sorry, we couldn't confirm that your message was sent. Please check your internet connection.")
      + " To try again, tick the box above, then press Send.");
    // Google accepts each tick once, so trying again needs a new one.
    recaptchaRef.current?.reset();
    setRecaptcha(null);
  }

  return (
    <div className="mx-1 mb-2">
      {/* POST keeps the visitor's details out of the address bar if the form is ever sent without this script. */}
      <form className={submitted ? "hidden" : ""} onSubmit={handleSubmit} method="POST">
        <div className="text-lg">
          <span>Name {required}</span>
          <div className="lg:flex text-sm">
            <div className="pr-2">
              <label htmlFor="first-name" className="block">First Name</label>
              <input id="first-name" name="firstName" type="text" autoComplete="given-name" className={`${inputClass} h-9 w-72`} maxLength={maxNameLength} required/><br/>
            </div>
            <div className="lg:pl-2">
              <label htmlFor="last-name" className="block">Last Name</label>
              <input id="last-name" name="lastName" type="text" autoComplete="family-name" className={`${inputClass} h-9 w-72`} maxLength={maxNameLength} required/><br/>
            </div>
          </div>
        </div>
        <label htmlFor="email" className="block text-lg mt-2">Email Address {required}</label>
        <input id="email" name="email" type="email" autoComplete="email" className={`${inputClass} h-9 w-72`} maxLength={maxNameLength} required/><br/>
        <label htmlFor="subject" className="block text-lg mt-2">Subject {required}</label>
        <input id="subject" name="subject" type="text" className={`${inputClass} h-9 lg:w-96 w-80 max-w-full`} maxLength={maxTextLength} required/><br/>
        <label htmlFor="message" className="block text-lg mt-2">Message {required}</label>
        <textarea ref={messageRef} id="message" name="message" rows={3} className={`${inputClass} lg:w-96 w-80 max-w-full block`} onChange={(e) => setMessageLength(e.target.value.length)} maxLength={maxTextLength} aria-describedby="message-length" required></textarea>
        <div id="message-length" className="text-xs mb-1">Characters left: {maxTextLength - messageLength}</div>
        <div className="grid grid-cols-[auto_auto] w-min mt-1">
          <ReCAPTCHA ref={recaptchaRef} className="col-start-1 mr-0" sitekey="6Lc0jhwqAAAAABLh_I3tv2wqjqCIZMAVHu5_NPTZ" onChange={setRecaptcha} />
          <span className={`col-start-2 text-2xl text-red-600 text-left ${recaptcha ? "hidden" : ""} block`}>*</span>
        </div>
        <div role="alert" className="text-red-800 lg:w-96 w-80 max-w-full">{problem}</div>
        <button type="submit" className="clear-both border border-black bg-white px-2 py-1 rounded mt-1 hover:bg-yellow-50 disabled:bg-gray-300" disabled={!recaptcha || submitting}>{submitting ? "Sending..." : "Send"}</button>
      </form>
      <div role="status" className="mt-2 text-lg">
        {submitted && "Thank you. Your message has been sent."}
      </div>
    </div>
  )
}
export default ContactForm
