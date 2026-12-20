import { useTranslation } from 'react-i18next'
import { Section } from '../components/Section'
import { profile } from '../data/profile'
import './PageViews.css'

export function PageViews() {
  const { t } = useTranslation()

  return (
    <Section id="page-views" eyebrow={t('pageViews.eyebrow')} title={t('pageViews.title')}>
      <div className="page-views">
        {/* Intrinsic size of the badge image (408×150, theme=original-new): lets
            the browser reserve the aspect ratio before the third-party image
            arrives, so the widgets rail does not grow after load (layout shift,
            and a `/#section` deep link that would otherwise land ~90px low on
            mobile). */}
        <img
          className="page-views__badge"
          src={profile.pageViewsUrl}
          alt={t('pageViews.alt')}
          width={408}
          height={150}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            // Graceful fallback: hide the badge (and its broken-image icon) if
            // the counter service is unreachable.
            e.currentTarget.style.display = 'none'
          }}
        />
      </div>
    </Section>
  )
}
