import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge, Button, buttonClass, Card, Choice, ChoiceGroup, Field, Heading, Input, Notice, Section, Table, Th } from "../src";

const html = (node: React.ReactNode) => renderToStaticMarkup(node);

describe("components", () => {
  it("a field labels its control and links its hint and error to it", () => {
    const markup = html(
      <Field id="email" label="E-mail" hint="Never shared" error="Not an address">
        {(control) => <Input {...control} name="email" />}
      </Field>,
    );
    expect(markup).toContain('<label for="email"');
    expect(markup).toContain('id="email-hint"');
    expect(markup).toContain('id="email-error"');
    expect(markup).toMatch(/<input id="email" aria-describedby="email-hint email-error" aria-invalid="true"/);
    const quiet = html(<Field id="name" label="Name">{(control) => <Input {...control} />}</Field>);
    expect(quiet).not.toContain("aria-describedby");
    expect(quiet).not.toContain("aria-invalid");
  });

  it("variants and sizes keep a 44 px target; the caller's classes win", () => {
    for (const variant of ["primary", "secondary", "outline", "ghost", "framed"] as const) {
      for (const size of ["sm", "md", "lg"] as const) expect(buttonClass({ variant, size })).toMatch(/min-h-1[12]/);
    }
    expect(html(<Button className="bg-accent">Go</Button>)).toContain("bg-accent");
    expect(html(<Button className="bg-accent">Go</Button>)).not.toMatch(/[\s"]bg-primary[\s"]/);
    expect(buttonClass({ caps: true, block: true })).toContain("uppercase");
  });

  it("headings: the level for the outline, the size for the look", () => {
    expect(html(<Heading level={1} size="label">Codes</Heading>)).toMatch(/^<h1 class="[^"]*uppercase/);
    expect(html(<Heading>Programme</Heading>)).toMatch(/^<h2 class="font-display text-3xl/);
  });

  it("notices are announced; a warning as an alert", () => {
    expect(html(<Notice>Saved</Notice>)).toContain('role="status"');
    expect(html(<Notice tone="warning">Careful</Notice>)).toContain('role="alert"');
  });

  it("structure: cards with a title are sections, choices are radios in a fieldset, table headers are column headers", () => {
    expect(html(<Card title="Link">x</Card>)).toMatch(/^<section class="[^"]*rounded-card[^"]*"><h2/);
    const group = html(
      <ChoiceGroup legend="Coming?">
        <Choice name="c" value="yes" label="Yes" />
      </ChoiceGroup>,
    );
    expect(group).toMatch(/^<fieldset[^>]*><legend[^>]*>Coming\?<\/legend>/);
    expect(group).toContain('type="radio"');
    expect(html(<Table><thead><tr><Th>Name</Th></tr></thead></Table>)).toContain('<th scope="col"');
    expect(html(<Section tone="primary">x</Section>)).toContain("py-section");
    expect(html(<Badge tone="muted">Off</Badge>)).toContain("text-muted");
  });
});
