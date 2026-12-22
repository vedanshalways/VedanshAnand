import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <Image src="/Vedanshanand logo.png" alt="" width={34} height={34} style={{ height: 34, width: 'auto' }} />
        <p>Building things and competing from Sammamish, WA.</p>
        <ul>
          <li><a href="https://linkedin.com/in/vedansh-anand-175600360" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          <li><a href="https://www.instagram.com/__vedansh_anand__" target="_blank" rel="noopener noreferrer">Instagram</a></li>
          <li><a href="mailto:vedansh.always@gmail.com">Email</a></li>
        </ul>
      </div>
    </footer>
  );
}
