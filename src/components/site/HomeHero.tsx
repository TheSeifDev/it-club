import Link from "next/link";
import { HeroVideo } from "./HeroVideo";
import styles from "./home-hero.module.css";

export type HeroPerson = {
  id: string;
  slug: string;
  name: string;
  role?: string;
};

/** One composition, one existing film; the laptop opens into this same layer. */
export function HomeHero() {
  return (
    <section className={styles.root} id="home" data-editorial-hero aria-labelledby="home-hero-title">
      <div className={styles.frame} data-hero-sticky>
        <div className={styles.film} data-editorial-film>
          <div className={styles.media} data-hero-media>
            <HeroVideo className={styles.video} controlClassName={styles.filmControl} />
          </div>
          <div className={styles.shade} data-hero-shade aria-hidden="true" />
        </div>

        <div className={styles.content}>
          <div className={styles.copy} data-hero-copy>
            <p className={styles.eyebrow} data-editorial-hero-support>
              <span className={styles.signal} aria-hidden="true" />
              IT CLUB <span className={styles.eyebrowQuiet}>/ BATU</span>
            </p>
            <h1 id="home-hero-title" className={styles.title}>
              <span className={styles.line}><span data-editorial-hero-line>Fostering tech,</span></span>
              <span className={styles.line}><span className={styles.accent} data-editorial-hero-line>real impact.</span></span>
            </h1>
            <p className={styles.lead} data-hero-lead data-editorial-hero-support>
              A dynamic, student-led IT club at BATU under Prof. Dr. Osama Al-Nahhas — driving innovation through workshops, hackathons, and industry collaborations.
            </p>
            <div className={styles.actions} data-editorial-hero-action>
              <Link href="/committee" className={styles.primary} data-magnetic data-cursor="Meet">
                Meet the club <span aria-hidden="true">↗</span>
              </Link>
              <Link href="/committee#tracks-index" className={styles.secondary} data-cursor="Explore">
                Explore the tracks <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>

        <div className={styles.footer} data-editorial-hero-support>
          <div className={styles.identity}>
            <span>Student-led. Built together.</span>
            <span className={styles.arabic} lang="ar" dir="rtl">الفضول بداية. والفريق يكمل.</span>
          </div>
          <a href="#about" className={styles.scroll} data-hero-scroll aria-label="Scroll to about the club">
            Discover the club <span aria-hidden="true">↓</span>
          </a>
          <span className={styles.location}>Borg Al Arab<br /><span>Technological University</span></span>
        </div>
      </div>
    </section>
  );
}
