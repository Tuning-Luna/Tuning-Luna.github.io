import { useTranslation } from 'react-i18next'
import { Section } from '../components/Section'
import './About.css'

export function About() {
  const { t } = useTranslation()

  return (
    <Section id="about" eyebrow={t('about.eyebrow')} title={t('about.title')}>
      <div className="about__body">
        <p className="about__p">{t('about.p1')}</p>
        <p className="about__p">{t('about.p2')}</p>
      </div>
    </Section>
  )
}
