import Stage from '@/scene/Stage';
import AwardButton from '@/scene/AwardButton';
import { EMAIL, activities, honors, nowItems, projects } from '@/scene/content';

// The words live here as normal page sections. Each [data-stop] section lines
// up, in order, with a station in src/scene/stations.ts; scrolling between
// them drives the robot from one station to the next.

function Stop({ id, className = '', children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} data-stop className={`stop ${className}`}>
      <div className="stop-in">
        <div className="copy">{children}</div>
      </div>
    </section>
  );
}

// Only shown when the browser has no WebGL.
function Flat({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="flat-pic" src={src} alt={alt} loading="lazy" />;
}

export default function Home() {
  return (
    <>
      <Stage />
      <div className="copy-layer">
        <section id="top" data-stop className="stop stop-hero">
          <div className="stop-in">
            <div className="copy">
              <h1 className="display hero-name">Vedansh Anand</h1>
              <p className="lede">
                11th grader at Eastside Catholic in Sammamish, WA. I build AI tools, fintech apps, and robots, and I like competing.
              </p>
              <div className="actions">
                <a href="#projects" className="btn">See my work</a>
                <a href="#contact" className="text-link">Get in touch</a>
              </div>
            </div>
          </div>
        </section>

        <div id="projects">
          {projects.map((p, i) => (
            <Stop key={p.name} id={`project-${i}`}>
              <h2 className="display">{p.name}</h2>
              <p className="meta">{p.tag}, {p.year}</p>
              <Flat src={p.image} alt={`${p.name} website`} />
              <p className="body">{p.description}</p>
              <p className="tech">{p.tech.join(', ')}</p>
              <a href={p.href} target="_blank" rel="noopener noreferrer" className="text-link strong">Open {p.url}</a>
            </Stop>
          ))}
        </div>

        <Stop id="about">
          <h2 className="display">From India to Sammamish, building things along the way.</h2>
          <Flat src="/scene/me.jpg" alt="Vedansh Anand" />
          <p className="body">
            I&apos;m Vedansh, a student originally from India, now studying in the USA at Eastside Catholic, Class of 2028. I like building things and I aspire to do great things. I also like competing.
          </p>
          <h3>Right now</h3>
          <ul className="now">
            {nowItems.map(n => <li key={n.lead}><strong>{n.lead}</strong> {n.rest}</li>)}
          </ul>
        </Stop>

        <div id="activities">
          {activities.map((a, i) => (
            <Stop key={a.name} id={`activity-${i}`}>
              <h2 className="display">{a.name}</h2>
              <p className="meta">{a.role ?? a.category}</p>
              <p className="body">{a.description}</p>
              {a.href && <a href={a.href} target="_blank" rel="noopener noreferrer" className="text-link strong">Open {a.url}</a>}
            </Stop>
          ))}
        </div>

        <div id="awards">
          {[0, 1, 2].map(w => (
            <Stop key={w} id={`awards-${w}`}>
              {w === 0 ? <h2 className="display">On and off the field.</h2> : null}
              <ul className="award-list">
                {honors.slice(w * 3, w * 3 + 3).map((h, k) => (
                  <li key={h.image}>
                    <AwardButton index={w * 3 + k}>
                      <strong>{h.award}</strong>
                      <span>{h.issuer}, {h.date}. {h.desc}</span>
                    </AwardButton>
                  </li>
                ))}
              </ul>
            </Stop>
          ))}
        </div>

        <Stop id="contact" className="stop-contact">
          <h2 className="display contact-title">Let&apos;s talk.</h2>
          <p className="lede">Whether it is a startup idea, a collab, or just a good conversation, my inbox is always open.</p>
          <a href={`mailto:${EMAIL}`} className="email">{EMAIL}</a>
          <ul className="contact-links">
            <li><a className="text-link" href="tel:+13609328464">+1 360-932-8464</a></li>
            <li><a className="text-link" href="https://linkedin.com/in/vedansh-anand-175600360" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
            <li><a className="text-link" href="https://www.instagram.com/__vedansh_anand__" target="_blank" rel="noopener noreferrer">Instagram</a></li>
          </ul>
        </Stop>
      </div>
    </>
  );
}
