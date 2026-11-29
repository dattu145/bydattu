import Legal from '@/components/ui/Legal';
import { SITE } from '@/content/site';

export const metadata = { title: 'Terms' };

export default function Terms() {
  return <Legal title="Terms" sections={[
    ['Using this site', `This website is the portfolio of ${SITE.person} (${SITE.name}). Content is provided for information only.`],
    ['Projects', 'Every engagement is governed by its own written proposal and agreement, which take precedence over these terms.'],
    ['Intellectual property', 'Site design, code and original artwork belong to their respective owners. Client work is shown with permission.'],
    ['Contact', `Questions about these terms can be sent to ${SITE.email}.`],
  ]} />;
}
