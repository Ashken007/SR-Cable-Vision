import type { Request, Response } from 'express';
import {
  getCCAvenueConfig,
  decryptCCAvenue,
  parseQueryParams,
  parseRequestBody,
  renderRedirectHtml,
} from '../_ccavenueCore';

export default async function handler(req: Request, res: Response) {
  try {
    const config = getCCAvenueConfig(req);
    const body = await parseRequestBody(req);

    const encResp = body?.encResp || (req.query?.encResp as string);

    if (!encResp) {
      res.setHeader('Content-Type', 'text/html');
      return res.status(400).send(
        renderRedirectHtml({
          status: 'Failed',
          title: 'Invalid Payment Callback',
          message: 'No encrypted response payload was received from CCAvenue.',
          orderId: 'N/A',
          amount: '0',
          redirectUrl: '/?payment=failed&reason=no_payload',
        })
      );
    }

    if (!config.workingKey) {
      res.setHeader('Content-Type', 'text/html');
      return res.status(500).send(
        renderRedirectHtml({
          status: 'Failed',
          title: 'Server Configuration Error',
          message: 'CCAvenue Working Key is not configured on the server.',
          orderId: 'N/A',
          amount: '0',
          redirectUrl: '/?payment=failed&reason=missing_working_key',
        })
      );
    }

    const decryptedText = decryptCCAvenue(encResp, config.workingKey);
    const responseParams = parseQueryParams(decryptedText);

    const orderId = responseParams.order_id || '';
    const orderStatus = responseParams.order_status || '';
    const trackingId = responseParams.tracking_id || '';
    const bankRefNo = responseParams.bank_ref_no || '';
    const amountStr = responseParams.amount || '0';
    const planName = responseParams.merchant_param5 || 'Cable TV Plan';
    const failureMessage = responseParams.failure_message || responseParams.status_message || 'Payment was not completed.';

    const isSuccess = orderStatus.toLowerCase() === 'success';

    const redirectUrl = isSuccess
      ? `/?payment=success&orderId=${encodeURIComponent(orderId)}&amount=${encodeURIComponent(amountStr)}&planName=${encodeURIComponent(planName)}&trackingId=${encodeURIComponent(trackingId)}&bankRefNo=${encodeURIComponent(bankRefNo)}`
      : `/?payment=failed&orderId=${encodeURIComponent(orderId)}&status=${encodeURIComponent(orderStatus)}&message=${encodeURIComponent(failureMessage)}`;

    res.setHeader('Content-Type', 'text/html');
    return res.status(200).send(
      renderRedirectHtml({
        status: isSuccess ? 'Success' : 'Failed',
        title: isSuccess ? 'Payment Successful!' : 'Payment Failed',
        message: isSuccess
          ? `Your payment of ₹${amountStr} for ${planName} was successful. Order ID: ${orderId}. Redirecting to your dashboard...`
          : `CCAvenue reported status: ${orderStatus}. ${failureMessage}`,
        orderId,
        amount: amountStr,
        redirectUrl,
      })
    );
  } catch (err: any) {
    console.error('[CCAvenue Response Handler Error]:', err);
    res.setHeader('Content-Type', 'text/html');
    return res.status(500).send(
      renderRedirectHtml({
        status: 'Failed',
        title: 'Payment Processing Error',
        message: err?.message || 'An error occurred while decrypting payment response.',
        orderId: 'N/A',
        amount: '0',
        redirectUrl: '/?payment=failed&reason=decrypt_error',
      })
    );
  }
}
