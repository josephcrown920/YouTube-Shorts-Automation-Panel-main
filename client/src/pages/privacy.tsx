import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="text-privacy-title">Privacy Policy</h1>
      </div>
      <p className="text-muted-foreground text-sm">Last updated: March 2, 2026</p>
      <p className="text-sm text-muted-foreground">
        YouTube Shorts Automation for Creators ("we," "us," or "our") operates a web-based service that automates
        YouTube Shorts video uploads with AI-generated metadata. This Privacy Policy describes how we collect,
        use, store, and protect your information when you use our service.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Information We Collect</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <p><strong className="text-foreground">Account Information:</strong> When you sign in via Replit Auth (Google, GitHub, Apple, or email), we collect your name, email address, and profile picture as provided by your login provider.</p>
          <p><strong className="text-foreground">Payment Information:</strong> For cryptocurrency payments, we collect transaction hashes. For bank transfers, we collect sender names. We do not store credit card numbers directly — Flutterwave and Paystack handle card payment processing.</p>
          <p><strong className="text-foreground">YouTube Account Data:</strong> When you connect your YouTube account, we access:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>The ability to upload videos to your YouTube channel on your behalf</li>
            <li>Video metadata including titles, descriptions, view counts, likes, and comments for videos uploaded through our service</li>
            <li>Your YouTube channel information needed to verify the connection</li>
          </ul>
          <p><strong className="text-foreground">Video Content:</strong> Videos you upload to our platform for processing. These are stored temporarily on our servers for the purpose of processing and uploading to YouTube.</p>
          <p><strong className="text-foreground">Usage Data:</strong> Upload history, automation settings, scheduler preferences, and channel branding configuration.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. How We Use Your Information</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We use the information we collect exclusively to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Provide, maintain, and improve our YouTube Shorts automation service</li>
            <li>Process your subscription payments and manage your account</li>
            <li>Generate AI-powered titles, descriptions, and SEO captions for your videos using OpenAI</li>
            <li>Upload videos to YouTube on your behalf using your authorized YouTube credentials</li>
            <li>Retrieve view counts and performance data for videos uploaded through our service</li>
            <li>Send important service updates and respond to your support requests</li>
          </ul>
        </CardContent>
      </Card>

      <Card id="youtube-api" className="border-primary/30">
        <CardHeader>
          <CardTitle className="text-base">3. Google API Services &amp; YouTube API Usage</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <p>Our application uses <strong className="text-foreground">YouTube API Services</strong>. By using our service, you agree to be bound by the following:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><a href="https://www.youtube.com/t/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a></li>
            <li><a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
          </ul>

          <p className="font-medium text-foreground mt-4">YouTube API Scopes We Request:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><code className="text-xs bg-muted px-1 rounded">youtube.upload</code> — To upload your videos to your YouTube channel</li>
            <li><code className="text-xs bg-muted px-1 rounded">youtube.readonly</code> — To retrieve view counts, likes, and analytics for your uploaded videos</li>
            <li><code className="text-xs bg-muted px-1 rounded">youtube.force-ssl</code> — To securely manage video metadata on your channel</li>
          </ul>

          <p className="font-medium text-foreground mt-4">How We Use YouTube Data:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>We upload videos to your YouTube channel only when you initiate the automation process</li>
            <li>We read video statistics (views, likes, comments) only for videos uploaded through our service, to display analytics in your dashboard</li>
            <li>We store YouTube video IDs and metadata (title, description, view count) in our database to track your uploaded shorts</li>
            <li>We do not access, read, modify, or delete any videos on your channel that were not uploaded through our service</li>
          </ul>

          <p className="font-medium text-foreground mt-4">How We Store YouTube Credentials:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Your YouTube OAuth tokens (access token and refresh token) are stored securely on our server</li>
            <li>Tokens are used exclusively to upload videos and retrieve analytics on your behalf</li>
            <li>Tokens are never shared with third parties, exposed to the frontend, or used for any purpose other than operating this service</li>
            <li>When you disconnect your YouTube account, all stored tokens are immediately deleted</li>
          </ul>

          <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-md">
            <p className="font-medium text-foreground text-sm">Google API Services Limited Use Disclosure</p>
            <p className="mt-2">
              YouTube Shorts Automation for Creators' use and transfer to any other app of information received from
              Google APIs will adhere to the{" "}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-primary underline" target="_blank" rel="noopener noreferrer">
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
          </div>

          <p className="font-medium text-foreground mt-4">Revoking YouTube Access:</p>
          <p>You can revoke our access to your YouTube account at any time by:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Clicking "Disconnect YouTube" in the YouTube Connect page within our app</li>
            <li>Visiting your <a href="https://myaccount.google.com/permissions" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Account Permissions</a> page and removing "YouTube Shorts Automation for Creators"</li>
          </ul>
          <p>When you revoke access, all stored YouTube tokens are deleted from our servers and we can no longer upload videos or access data on your behalf.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">4. AI-Powered Features</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We use OpenAI's API services to generate video titles, descriptions, and to power the AI assistant chatbot. The following data may be sent to OpenAI for processing:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Video filenames (used to generate relevant titles and descriptions)</li>
            <li>Your channel branding settings (niche, tone, target audience, keywords)</li>
            <li>Your chat messages when using the AI assistant</li>
          </ul>
          <p>We do not send your video files, YouTube credentials, personal information, or payment details to OpenAI. OpenAI's <a href="https://openai.com/policies/privacy-policy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a> applies to data processed by their services.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">5. Data Sharing and Third Parties</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We do not sell, trade, or rent your personal information. We share data only with:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong className="text-foreground">YouTube (Google):</strong> Video files and metadata are sent to YouTube when you initiate uploads through our automation service.</li>
            <li><strong className="text-foreground">OpenAI:</strong> Video filenames and branding context are sent to generate AI-powered titles and descriptions.</li>
            <li><strong className="text-foreground">Flutterwave & Paystack:</strong> Payment processing for card and mobile money subscriptions. We do not store your card details.</li>
            <li><strong className="text-foreground">Replit:</strong> Authentication is handled through Replit's OpenID Connect service.</li>
          </ul>
          <p>We may also disclose information when required by law or to protect our legal rights.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">6. Data Storage and Security</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We implement the following security measures:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>All connections use HTTPS/TLS encryption</li>
            <li>Authentication is handled via Replit Auth with secure session management stored in PostgreSQL</li>
            <li>YouTube OAuth tokens are stored server-side and never exposed to the browser or frontend</li>
            <li>API routes are protected with authentication middleware</li>
            <li>File upload paths are sanitized to prevent directory traversal attacks</li>
            <li>Request body sizes are limited and rate limiting is applied</li>
          </ul>
          <p>While we implement industry-standard security measures, no method of transmission over the internet is 100% secure.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">7. Data Retention and Deletion</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p><strong className="text-foreground">Account Data:</strong> Retained as long as your account is active.</p>
          <p><strong className="text-foreground">Video Files:</strong> Videos uploaded to our platform are stored temporarily for processing. Once uploaded to YouTube, original video files may be retained in your vault for future use or deleted at your request.</p>
          <p><strong className="text-foreground">YouTube Tokens:</strong> Deleted immediately when you disconnect your YouTube account.</p>
          <p><strong className="text-foreground">Account Deletion:</strong> To delete your account and all associated data, contact us through our <a href="/contact" className="text-primary underline">Contact page</a> or email us at <a href="mailto:josephcrown920@gmail.com" className="text-primary underline">josephcrown920@gmail.com</a>. We will delete your data within 30 days of your verified request.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">8. Your Rights</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>You have the right to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Access the personal data we hold about you</li>
            <li>Request correction of inaccurate data</li>
            <li>Request deletion of your account and data</li>
            <li>Revoke YouTube API access at any time through your Google Account or our app</li>
            <li>Export your data upon request</li>
            <li>Opt out of non-essential communications</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">9. Children's Privacy</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Our service is not intended for children under the age of 13. We do not knowingly collect personal information from children under 13. If you are a parent or guardian and believe your child has provided us with personal information, please contact us and we will delete it.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">10. Changes to This Policy</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We may update this Privacy Policy from time to time. We will notify users of material changes by updating the "Last updated" date at the top of this page. Continued use of the service after changes constitutes acceptance of the revised policy.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">11. Contact Us</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>If you have questions about this Privacy Policy, your data, or wish to exercise your rights, please contact us:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Through our <a href="/contact" className="text-primary underline">Contact page</a></li>
            <li>Email: <a href="mailto:josephcrown920@gmail.com" className="text-primary underline">josephcrown920@gmail.com</a></li>
          </ul>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center pb-6">
        YouTube Shorts Automation for Creators · Privacy Policy · Effective March 2, 2026
      </p>
    </div>
  );
}
