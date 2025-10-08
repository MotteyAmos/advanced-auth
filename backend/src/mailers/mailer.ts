

import { config } from "../config/app.config";
import { resend } from "./resendClient";


type Params = {
    to:string | string[];
    subject: string;
    text: string;
    html: string;
    from?: string;
}



const mailer_sender = config.NODE_ENV == "development" ? 
                "Acme <onboarding@resend.dev>":
                `Acme <${config.MAILER_SENDER}>`

export const sendEmail= async ({
    to,
    subject,
    text,
    html,
    from 
}: Params)=> {
  const { data, error } = await resend.emails.send({
    from: mailer_sender,
    to: ['delivered@resend.dev'],
    subject: 'Hello World',
    html: '<strong>It works!</strong>',
  });

//   if (error) {
//     return console.error({ error });
//   }

  return { data,error}
};