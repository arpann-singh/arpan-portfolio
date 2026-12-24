declare module '@studio/functions' {
  export type WebRequestHandler = (request: Request) => Promise<Response>;

  export class FirestoreRepositoryAdapter {
    constructor(db: unknown);
  }

  export class FirebaseAuthTokenVerifier {
    constructor(options: {
      app: unknown;
      projectId: string;
      allowDemoToken?: boolean;
      serverSigningSecret?: string;
    });
  }

  export class FirebaseAdminAuthorizer {
    constructor(options: {
      repo: FirestoreRepositoryAdapter;
      allowedAdminEmails?: readonly string[];
    });
  }

  export class ImgbbMediaStorageAdapter {
    constructor(options: { apiKey: string });
  }

  export class HttpWebsiteCacheRevalidator {
    constructor(options: { websiteUrl: string; revalidationSecret: string });
  }

  export class PortfolioService {
    constructor(options: {
      repo: FirestoreRepositoryAdapter;
      mediaStorage: ImgbbMediaStorageAdapter;
      revalidator: HttpWebsiteCacheRevalidator;
      config: {
        previewSecret: string;
        contactIpSalt: string;
        websiteUrl: string;
      };
    });
  }

  export function createPortfolioHttpHandler(options: {
    service: PortfolioService;
    tokenVerifier: FirebaseAuthTokenVerifier;
    adminAuthorizer: FirebaseAdminAuthorizer;
    allowedOrigins: readonly string[];
  }): WebRequestHandler;
}
