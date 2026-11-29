import Legal from '@/components/ui/Legal';
import { SITE } from '@/content/site';

export const metadata = { title: 'Privacy' };

export default function Privacy() {
  return <Legal title="Privacy" sections={[
    ['What I collect', 'Only what you send me through the contact form or by email: your name, email address and project details.'],
    ['How it is used', 'To reply to your enquiry and, if we work together, to deliver the project. Your data is never sold or shared for marketing.'],
    ['Analytics', 'This site may use privacy-friendly, cookie-less analytics to understand aggregate traffic. No personal profiles are built.'],
    ['Your rights', `You can ask to see, correct or delete anything I hold about you at any time by writing to ${SITE.email}.`],
  ]} />;
}
