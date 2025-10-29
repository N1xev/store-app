"use client";

import { useState } from "react";
import { Mail, MapPin, Phone, Clock, Send } from "lucide-react";

export default function ContactPage() {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        subject: "",
        message: "",
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const contactInfo = [
        {
            icon: Mail,
            title: "Email",
            details: "support@example.com",
            link: "mailto:support@example.com",
        },
        {
            icon: Phone,
            title: "Phone",
            details: "+1 (555) 123-4567",
            link: "tel:+15551234567",
        },
        {
            icon: MapPin,
            title: "Address",
            details: "123 Business St, Suite 100, City, State 12345",
            link: null,
        },
        {
            icon: Clock,
            title: "Working Hours",
            details: "Mon - Fri: 9:00 AM - 6:00 PM",
            link: null,
        },
    ];

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));

        console.log("Form submitted:", formData);

        // Reset form
        setFormData({ name: "", email: "", subject: "", message: "" });
        setIsSubmitting(false);

        alert("Message sent successfully!");
    };

    return (
        <div className="min-h-screen w-full bg-background">
            <div className="container mx-auto px-4 py-12 max-w-6xl">
                {/* Hero Section */}
                <div className="space-y-4 text-center mb-16">
                    <h1 className="text-4xl font-bold tracking-tight">
                        Contact Us
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                        Have a question or need assistance? We're here to help.
                        Reach out to us through any of the channels below.
                    </p>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Contact Information */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="space-y-4">
                            <h2 className="text-2xl font-semibold tracking-tight">
                                Get in Touch
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Feel free to contact us through any of these
                                channels. We typically respond within 24 hours.
                            </p>
                        </div>

                        <div className="space-y-4">
                            {contactInfo.map((item) => (
                                <div
                                    key={item.title}
                                    className="rounded-lg border bg-card p-4 shadow-sm">
                                    <div className="flex items-start gap-3">
                                        <div className="rounded-lg bg-primary/10 p-2">
                                            <item.icon className="h-4 w-4 text-primary" />
                                        </div>
                                        <div className="space-y-1 flex-1 min-w-0">
                                            <h3 className="text-sm font-semibold">
                                                {item.title}
                                            </h3>
                                            {item.link ? (
                                                <a
                                                    href={item.link}
                                                    className="text-sm text-muted-foreground hover:text-primary transition-colors wrap-break-words">
                                                    {item.details}
                                                </a>
                                            ) : (
                                                <p className="text-sm text-muted-foreground wrap-break-words">
                                                    {item.details}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Contact Form */}
                    <div className="lg:col-span-2">
                        <div className="rounded-lg border bg-card p-6 md:p-8 shadow-sm">
                            <h2 className="text-2xl font-semibold tracking-tight mb-6">
                                Send us a Message
                            </h2>

                            <div className="space-y-6">
                                {/* Name Input */}
                                <div className="space-y-2">
                                    <label
                                        htmlFor="name"
                                        className="text-sm font-medium">
                                        Name
                                    </label>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={handleChange}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                        placeholder="Your name"
                                    />
                                </div>

                                {/* Email Input */}
                                <div className="space-y-2">
                                    <label
                                        htmlFor="email"
                                        className="text-sm font-medium">
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={handleChange}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                        placeholder="your.email@example.com"
                                    />
                                </div>

                                {/* Subject Input */}
                                <div className="space-y-2">
                                    <label
                                        htmlFor="subject"
                                        className="text-sm font-medium">
                                        Subject
                                    </label>
                                    <input
                                        id="subject"
                                        name="subject"
                                        type="text"
                                        required
                                        value={formData.subject}
                                        onChange={handleChange}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                        placeholder="How can we help?"
                                    />
                                </div>

                                {/* Message Textarea */}
                                <div className="space-y-2">
                                    <label
                                        htmlFor="message"
                                        className="text-sm font-medium">
                                        Message
                                    </label>
                                    <textarea
                                        id="message"
                                        name="message"
                                        required
                                        value={formData.message}
                                        onChange={handleChange}
                                        rows={5}
                                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                                        placeholder="Tell us more about your inquiry..."
                                    />
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
                                    {isSubmitting ? (
                                        <>
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="h-4 w-4" />
                                            Send Message
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FAQ or Additional Info Section */}
                <div className="mt-16 rounded-lg border bg-muted/50 p-8">
                    <div className="max-w-3xl mx-auto text-center space-y-4">
                        <h2 className="text-2xl font-semibold tracking-tight">
                            Looking for Quick Answers?
                        </h2>
                        <p className="text-muted-foreground">
                            Check out our FAQ section for immediate answers to
                            common questions, or browse our help center for
                            detailed guides and tutorials.
                        </p>
                        <div className="flex justify-center gap-4 pt-4">
                            <a
                                href="/faq"
                                className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-6 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                                View FAQ
                            </a>
                            <a
                                href="/help"
                                className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-6 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                                Help Center
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
