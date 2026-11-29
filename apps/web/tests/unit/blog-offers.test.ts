import { describe, expect, it } from "vitest";
import {
  freeLessonHref,
  offerForPost,
  OFFER_COURSES,
  OFFER_PRODUCTS,
} from "@/lib/blog-offers";
import { getAllPosts } from "@/lib/blog";

const post = (slug: string, tags: string[] = [], title = slug) => ({
  slug,
  title,
  tags,
});

describe("offerForPost", () => {
  it("gives SELinux posts the SELinux course and the CIS hardening playbook", () => {
    const offer = offerForPost(
      post("selinux-apache-php-fpm-setup", ["SELinux", "Apache", "RHEL"])
    );
    expect(offer?.course?.slug).toBe("selinux-system-admins");
    expect(offer?.product?.slug).toBe("rhel9-cis-hardening-playbook");
  });

  it("prefers the post's subject over the platform tag", () => {
    // RHEL is only where the playbook runs: the subject is Ansible.
    expect(
      offerForPost(post("ansible-playbook-docker-install", ["Ansible", "RHEL"]))
        ?.course?.slug
    ).toBe("ansible-quickstart");
    // Kubernetes posts that mention hardening stay Kubernetes posts.
    expect(
      offerForPost(post("kubernetes-pod-security-standards", ["kubernetes", "hardening"]))
        ?.course?.slug
    ).toBe("kubernetes-on-your-mac");
  });

  it("matches the Grafana and Prometheus posts to the monitoring course", () => {
    expect(
      offerForPost(post("grafana-dashboard-best-practices", ["Grafana", "Monitoring"]))
        ?.course?.slug
    ).toBe("monitor-homelab-opentelemetry");
  });

  it("offers only the playbook for hardening posts with no matching course", () => {
    const offer = offerForPost(post("ssh-hardening-best-practices", ["SSH", "Security"]));
    expect(offer?.course).toBeNull();
    expect(offer?.product?.slug).toBe("rhel9-cis-hardening-playbook");
  });

  it("matches whole words only", () => {
    // "cis" inside "decisions", "express" inside "expression", "helm" inside "helmet".
    expect(offerForPost(post("architecture-decisions-log", ["Decisions"]))).toBeNull();
    expect(offerForPost(post("regular-expression-guide", ["Regex"]))).toBeNull();
    expect(offerForPost(post("helmet-safety", []))).toBeNull();
  });

  it("returns null when no course covers the subject", () => {
    expect(
      offerForPost(post("ubuntu-vs-fedora-which-to-pick", ["Linux", "Ubuntu", "Fedora"]))
    ).toBeNull();
  });

  it("gives every SELinux post in the blog the SELinux course", () => {
    const selinux = getAllPosts().filter((p) => p.slug.includes("selinux"));
    expect(selinux.length).toBeGreaterThan(5);
    for (const p of selinux) {
      expect(offerForPost(p)?.course?.slug, p.slug).toBe("selinux-system-admins");
    }
  });
});

describe("freeLessonHref", () => {
  it("links to the first lesson, or to the course page when it is unknown", () => {
    expect(
      freeLessonHref({ slug: "docker-fundamentals", title: "x", freeLesson: "what-are-containers" })
    ).toBe("/courses/docker-fundamentals/lessons/what-are-containers");
    expect(freeLessonHref({ slug: "docker-fundamentals", title: "x", freeLesson: null })).toBe(
      "/courses/docker-fundamentals"
    );
  });
});

describe("offer catalog", () => {
  it("uses URL-safe slugs and non-empty titles", () => {
    for (const c of OFFER_COURSES) {
      expect(c.slug).toMatch(/^[a-z0-9-]+$/);
      expect(c.freeLesson ?? "x").toMatch(/^[a-z0-9-]+$/);
      expect(c.title.length).toBeGreaterThan(3);
    }
    for (const p of OFFER_PRODUCTS) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.title.length).toBeGreaterThan(3);
    }
  });

  it("states no price", () => {
    const text = JSON.stringify([OFFER_COURSES, OFFER_PRODUCTS]);
    expect(text).not.toMatch(/[€$]|EUR|USD/);
  });
});
