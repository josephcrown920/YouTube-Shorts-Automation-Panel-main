import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <FileText className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="text-terms-title">Terms of Service</h1>
      </div>
      <p className="text-muted-foreground text-sm">Last updated: March 2, 2026</p>
      <p className="text-sm text-muted-foreground">
        Please read these Terms of Service ("Terms") carefully before using YouTube Shorts Automation for Creators
        ("the Service"). By accessing or using the Service, you agree to be bound by these Terms.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Description of Service</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>YouTube Shorts Automation for Creators is a web-based platform that helps content creators automate YouTube Shorts uploads. The Service includes:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Video upload and storage (Video Vault)</li>
            <li>AI-powered title and description generation using OpenAI</li>
            <li>Automated video uploading to YouTube via Google's YouTube API</li>
            <li>Analytics dashboard for tracking video performance</li>
            <li>Scheduling and automation engine for timed uploads</li>
            <li>AI assistant chatbot for support</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Account and Eligibility</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>To use the Service, you must:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Be at least 13 years of age</li>
            <li>Create an account through Replit Auth (Google, GitHub, Apple, or email sign-in)</li>
            <li>Provide accurate and complete information</li>
            <li>Be responsible for all activity that occurs under your account</li>
          </ul>
          <p>You must not share your account credentials or allow unauthorized access to your account.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">3. Subscription and Payments</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p><strong className="text-foreground">Free Trial:</strong> New users receive a 30-minute free trial with full access to all features. No payment is required to start the trial.</p>
          <p><strong className="text-foreground">Monthly Subscription:</strong> After the trial, access requires a $5/month subscription. Payment can be made via:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Credit/debit card through Flutterwave or Paystack</li>
            <li>Cryptocurrency (USDC/USDT on ERC-20 network)</li>
            <li>Bank transfer (Nigeria — UBA)</li>
          </ul>
          <p><strong className="text-foreground">Stories Hub Add-on:</strong> An optional $1/month add-on for multi-platform story distribution.</p>
          <p>Crypto and bank transfer payments are subject to manual verification. Subscriptions are activated upon confirmed payment.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">4. YouTube API and Google Terms</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>The Service uses YouTube API Services. By connecting your YouTube account and using our Service, you also agree to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><a href="https://www.youtube.com/t/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a></li>
            <li><a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
          </ul>
          <p>You are responsible for ensuring that the videos you upload through our Service comply with YouTube's Community Guidelines and copyright policies. We are not responsible for any actions taken by YouTube against your channel.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">5. User Content and Responsibilities</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>You retain ownership of all videos and content you upload to the Service. By using our Service, you grant us a limited, non-exclusive license to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Store and process your videos on our servers for the purpose of automation</li>
            <li>Generate AI-powered metadata (titles, descriptions) for your videos</li>
            <li>Upload your videos to your YouTube channel on your behalf</li>
          </ul>
          <p>You represent and warrant that:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>You own or have the necessary rights to all content you upload</li>
            <li>Your content does not infringe on any third-party rights</li>
            <li>Your content complies with applicable laws and YouTube's policies</li>
            <li>You will not use the Service to upload illegal, harmful, or misleading content</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">6. AI-Generated Content</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Our Service uses OpenAI to generate video titles and descriptions. While we strive for high-quality output:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>AI-generated content may not always be accurate or appropriate</li>
            <li>You are responsible for reviewing and approving all content before it is uploaded to YouTube</li>
            <li>We are not liable for any consequences of AI-generated content uploaded to your channel</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">7. Prohibited Uses</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>You may not use the Service to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Upload content that violates copyright, trademark, or other intellectual property rights</li>
            <li>Upload harmful, abusive, hateful, or violent content</li>
            <li>Spam, deceive, or mislead YouTube viewers</li>
            <li>Circumvent YouTube's policies or terms of service</li>
            <li>Attempt to reverse-engineer, hack, or compromise the Service</li>
            <li>Use automated tools to abuse the Service or exceed fair usage limits</li>
          </ul>
          <p>We reserve the right to suspend or terminate accounts that violate these terms.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">8. Service Availability</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We strive to keep the Service available at all times, but we do not guarantee uninterrupted service. The Service may be temporarily unavailable due to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Scheduled maintenance and updates</li>
            <li>Technical issues beyond our control</li>
            <li>YouTube API downtime or rate limiting</li>
            <li>Third-party service outages (OpenAI, Flutterwave, Paystack, Replit)</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">9. Limitation of Liability</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>To the maximum extent permitted by applicable law, YouTube Shorts Automation for Creators and its operators shall not be liable for:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Any indirect, incidental, special, or consequential damages</li>
            <li>Loss of profits, data, or business opportunities</li>
            <li>YouTube channel strikes, suspensions, or terminations resulting from uploaded content</li>
            <li>Inaccurate AI-generated titles or descriptions</li>
            <li>Service interruptions or data loss</li>
          </ul>
          <p>Our total liability shall not exceed the amount you paid for the Service in the preceding 12 months.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">10. Termination</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>You may stop using the Service at any time by disconnecting your YouTube account and canceling your subscription.</p>
          <p>We may suspend or terminate your access if you violate these Terms, engage in fraudulent activity, or upon request by YouTube/Google.</p>
          <p>Upon termination, we will delete your stored data in accordance with our <a href="/privacy" className="text-primary underline">Privacy Policy</a>.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">11. Changes to These Terms</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>We may update these Terms from time to time. We will notify users of material changes by updating the "Last updated" date. Continued use of the Service after changes constitutes acceptance of the revised Terms.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">12. Contact</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>For questions about these Terms, please contact us:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Through our <a href="/contact" className="text-primary underline">Contact page</a></li>
            <li>Email: <a href="mailto:josephcrown920@gmail.com" className="text-primary underline">josephcrown920@gmail.com</a></li>
          </ul>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center pb-6">
        YouTube Shorts Automation for Creators · Terms of Service · Effective March 2, 2026
      </p>
    </div>
  );
}
