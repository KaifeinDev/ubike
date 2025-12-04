// server/utils/bigquery.ts
import { BigQuery } from '@google-cloud/bigquery';

let bqClient: BigQuery | null = null;

export const getBigQueryClient = () => {
  if (bqClient) return bqClient;

  const config = useRuntimeConfig();

  bqClient = new BigQuery({
    projectId: config.gcpProjectId, // 確保 nuxt.config.ts 有對應這個變數
    credentials: {
      client_email: config.gcpClientEmail,
      // 這裡一樣要處理換行符號的問題
      private_key: config.gcpPrivateKey?.replace(/\\n/g, '\n'),
    },
  });

  return bqClient;
};
