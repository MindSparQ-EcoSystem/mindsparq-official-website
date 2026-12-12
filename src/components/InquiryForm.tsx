import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import type { Language, ProgramItem, SiteConfig } from '../types/platform';

interface InquiryFormProps {
  programs: ProgramItem[];
  config: SiteConfig;
  language: Language;
  defaultProgramSlug?: string;
}

const LEAD_SOURCES = ['Website', 'Google', 'Facebook', 'Instagram', 'TikTok', 'Referral'] as const;

export function InquiryForm({
  programs,
  config,
  language,
  defaultProgramSlug = 'abacus-mental-math',
}: InquiryFormProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [studentAge, setStudentAge] = useState('');
  const [programSlug, setProgramSlug] = useState(defaultProgramSlug);
  const [source, setSource] = useState<(typeof LEAD_SOURCES)[number]>('Website');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter the parent or student full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid contact phone or WhatsApp number.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          studentAge: studentAge.trim(),
          programSlug,
          source,
          message: message.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not submit inquiry.');
      }
      setSubmittedId(data.inquiry?.id ?? 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving your inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProgramTitle =
    programs.find((p) => p.slug === programSlug)?.title ?? 'MindSparQ Program';

  const whatsappText = encodeURIComponent(
    `Namaste MindSparQ! I submitted Admission Inquiry #${submittedId ?? ''} for ${selectedProgramTitle}. Name: ${fullName}, Phone: ${phone}.`,
  );

  if (submittedId !== null) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-3">
            <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {language === 'ne'
                ? 'तपाईंको भर्ना सोधपुछ सुरक्षित भयो'
                : 'Admission Inquiry Recorded'}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {language === 'ne'
                ? `सन्दर्भ नं. #MSQ-${submittedId} हाम्रो एडमिसन CRM मा दर्ता भएको छ। हाम्रो कालिकानगर, बुटवल-११ टोलीले छिट्टै सम्पर्क गर्नेछ।`
                : `Reference #MSQ-${submittedId} has been saved directly to our Admissions CRM. Our Kalikanagar, Butwal-11 academic coordinator will follow up with your orientation schedule.`}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={`https://wa.me/${config.whatsapp.replace(/\D/g, '')}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" />
                {language === 'ne' ? 'WhatsApp मा सन्देश पठाउनुहोस्' : 'Continue on WhatsApp'}
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  setFullName('');
                  setPhone('');
                  setEmail('');
                  setStudentAge('');
                  setMessage('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                {language === 'ne' ? 'अर्को सोधपुछ पठाउनुहोस्' : 'Submit Another Inquiry'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-6">
        <h3 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
          {language === 'ne'
            ? 'निःशुल्क अभिमुखीकरण र भर्ना सोधपुछ'
            : 'Book a Free Orientation & Admission Inquiry'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {language === 'ne'
            ? 'फारम भर्नुहोस् — तपाईंको विवरण सीधै हाम्रो एडमिसन डेस्कमा सुरक्षित हुनेछ।'
            : 'Every submission is stored in our admissions database and assigned for same-day counselor follow-up.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="inq-name"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'अभिभावक वा विद्यार्थीको पूरा नाम *' : 'Parent or Student Full Name *'}
          </label>
          <input
            id="inq-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Sita Devi Sharma"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="inq-phone"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'फोन / WhatsApp नम्बर *' : 'Phone / WhatsApp Number *'}
          </label>
          <input
            id="inq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+977 98XXXXXXXX"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="inq-email"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'इमेल (ऐच्छिक)' : 'Email Address (Optional)'}
          </label>
          <input
            id="inq-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="parent@example.com"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="inq-age"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'विद्यार्थीको उमेर / कक्षा' : 'Student Age / Grade'}
          </label>
          <input
            id="inq-age"
            type="text"
            value={studentAge}
            onChange={(e) => setStudentAge(e.target.value)}
            placeholder="e.g., 10 years · Grade 5"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="inq-program"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'रुचि भएको कार्यक्रम' : 'Program of Interest'}
          </label>
          <select
            id="inq-program"
            value={programSlug}
            onChange={(e) => setProgramSlug(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            {programs.map((prog) => (
              <option key={prog.slug} value={prog.slug}>
                {language === 'ne' && prog.titleNe ? prog.titleNe : prog.title}
              </option>
            ))}
            <option value="school-partnership">
              {language === 'ne' ? 'विद्यालय सहकार्य (School STEM Lab)' : 'School STEM Lab Partnership'}
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="inq-source"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {language === 'ne' ? 'तपाईंले हामीलाई कसरी चिन्नुभयो?' : 'How did you hear about us?'}
          </label>
          <select
            id="inq-source"
            value={source}
            onChange={(e) => setSource(e.target.value as (typeof LEAD_SOURCES)[number])}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor="inq-message"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          {language === 'ne' ? 'थप प्रश्न वा उपयुक्त समय' : 'Questions or Preferred Batch Time'}
        </label>
        <textarea
          id="inq-message"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Morning or evening shift, weekend robotics lab, or school partnership details..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {language === 'ne'
            ? 'विद्यार्थी र अभिभावकको जानकारी सुरक्षित रूपमा गोप्य राखिन्छ।'
            : 'Student and parent contact details are kept strictly private.'}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap cursor-pointer"
        >
          <Send className="h-4 w-4" />
          {submitting
            ? language === 'ne'
              ? 'सुरक्षित हुँदैछ...'
              : 'Saving Inquiry...'
            : language === 'ne'
              ? 'भर्ना सोधपुछ पठाउनुहोस्'
              : 'Submit Admission Inquiry'}
        </button>
      </div>
    </form>
  );
}
