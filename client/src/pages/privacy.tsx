import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="text-privacy-title">Privacy Policy</h1>
      </div>
      <p className="text-muted-foreground text-sm">Last updated: February 13, 2026</p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Information We Collect</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>When you use NBA's YouTube Shorts Automation, we collect the following information:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong className="text-foreground">Account Information:</strong> Name, email address, and profile picture provided through your login provider (Google, GitHub, Apple, or email).</li>
            <li><strong className="text-foreground">Payment Information:</strong> Transaction hashes for cryptocurrency payments and sender names for bank transfers. We do not store credit card details.</li>
            <li><strong className="text-foreground">YouTube Data:</strong> Video metadata (titles, descriptions, view counts) accessed through your authorized YouTube account connection.</li>
            <li><strong className="text-foreground">Usage Data:</strong> Information about how you interact with our service, including upload history and automation settings.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. How We Use Your Information</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We use the information we collect to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Provide, maintain, and improve our YouTube Shorts automation service.</li>
            <li>Process your subscription payments and manage your account.</li>
            <li>Generate AI-powered titles, descriptions, and SEO captions for your videos.</li>
            <li>Upload videos to YouTube on your behalf using your authorized credentials.</li>
            <li>Send important service updates and respond to your support requests.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">3. YouTube API Services</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Our service uses YouTube API Services. By using our service, you agree to be bound by the <a href="https://www.youtube.com/t/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a> and <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a>.</p>
          <p>We access your YouTube account only to upload videos and retrieve analytics data as authorized by you. You can revoke access at any time through your Google account settings.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">4. AI-Powered Features</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We use OpenAI's services to generate video titles, descriptions, and provide AI assistant support. Your video metadata may be sent to OpenAI for processing. OpenAI's usage policies apply to this data processing.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">5. Data Sharing and Disclosure</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>With service providers who assist in operating our platform (YouTube API, OpenAI).</li>
            <li>When required by law or to protect our legal rights.</li>
            <li>With your explicit consent.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">6. Data Security</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We implement industry-standard security measures to protect your personal information, including encrypted connections (HTTPS), secure authentication, and restricted database access. However, no method of transmission over the internet is 100% secure.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">7. Data Retention</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We retain your account information for as long as your account is active. If you wish to delete your account and associated data, please contact us through our Contact page. We will delete your data within 30 days of your request.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">8. Your Rights</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>You have the right to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Access the personal data we hold about you.</li>
            <li>Request correction of inaccurate data.</li>
            <li>Request deletion of your data.</li>
            <li>Revoke YouTube API access through your Google account settings.</li>
            <li>Opt out of non-essential communications.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">9. Contact Us</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>If you have questions about this Privacy Policy or wish to exercise your data rights, please reach out through our <a href="/contact" className="text-primary underline">Contact Us</a> page.</p>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center pb-6">
        This privacy policy is effective as of February 13, 2026 and may be updated from time to time.
      </p>
    </div>
  );
}
