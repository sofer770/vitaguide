// כותרת תחתונה קבועה בכל מסך: קרדיט, אתר וטלפון.
// לחיצה על הטלפון פותחת חלונית עם אפשרות לוואטסאפ או לשיחה.
import { useState } from 'react'
import { trackEvent } from '../lib/analytics'
import { MessageCircle, Phone, Globe } from 'lucide-react'
import { Modal } from './ui'

const PHONE_DISPLAY = '054-2135831'
const PHONE_INTL = '972542135831'
const SITE = 'https://el-habriut.co.il'

export default function Footer() {
  const [open, setOpen] = useState(false)
  return (
    <footer className="mt-10 border-t border-navy-900/10 px-4 pb-6 pt-6 text-center dark:border-white/10" aria-label="פרטי יוצר ויצירת קשר">
      <div className="space-y-1.5 text-base font-bold leading-relaxed text-navy-800 dark:text-slate-100 md:text-lg">
        <p>נוצר ע"י יאיר גלעדי ©</p>
        <p>"המרכז לבריאות טבעית"</p>
        <p className="flex flex-wrap items-center justify-center gap-x-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg px-1 text-teal-700 underline decoration-teal-500/40 underline-offset-4 hover:decoration-teal-500 dark:text-teal-300"
            dir="ltr"
            aria-haspopup="dialog"
          >
            {PHONE_DISPLAY}
          </button>
          <span aria-hidden>-</span>
          <a href={SITE} target="_blank" rel="noopener" className="rounded-lg px-1 text-teal-700 underline decoration-teal-500/40 underline-offset-4 hover:decoration-teal-500 dark:text-teal-300" dir="ltr">
            {SITE}
          </a>
        </p>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="יצירת קשר">
        <p className="mb-4 text-sm muted">
          יאיר גלעדי – המרכז לבריאות טבעית · <span dir="ltr">{PHONE_DISPLAY}</span>
        </p>
        <div className="grid gap-3">
          <a
            href={`https://wa.me/${PHONE_INTL}`}
            onClickCapture={() => trackEvent('contact-whatsapp', 'יצירת קשר: וואטסאפ')}
            target="_blank"
            rel="noopener"
            className="btn justify-start bg-[#25D366] py-3.5 text-base text-white hover:brightness-95"
            onClick={() => setOpen(false)}
          >
            <MessageCircle className="h-6 w-6" /> שליחת הודעה בוואטסאפ
          </a>
          <a href={`tel:+${PHONE_INTL}`} onClickCapture={() => trackEvent('contact-phone', 'יצירת קשר: שיחה')} className="btn-primary justify-start py-3.5 text-base" onClick={() => setOpen(false)}>
            <Phone className="h-6 w-6" /> חיוג לטלפון
          </a>
          <a href={SITE} target="_blank" rel="noopener" className="btn-ghost justify-start py-3.5 text-base" onClick={() => setOpen(false)}>
            <Globe className="h-6 w-6" /> לאתר המרכז לבריאות טבעית
          </a>
        </div>
      </Modal>
    </footer>
  )
}
