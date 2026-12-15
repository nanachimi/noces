import {
  Badge,
  Button,
  buttonClass,
  Card,
  Checkbox,
  Choice,
  ChoiceGroup,
  containerClass,
  EmptyState,
  Eyebrow,
  Field,
  Heading,
  Input,
  Notice,
  PageTitle,
  Select,
  Stat,
  Table,
  TBody,
  Td,
  Text,
  Textarea,
  TextLink,
  Th,
  THead,
} from "@noces/ui";
import { COLOR_TOKENS, CONTRAST_PAIRS, contrastRatio, PRESET_IDS, resolveTheme, themeStyle } from "@noces/ui/theme";
import type { CSSProperties, ReactNode } from "react";
import { adminMetadata, getAdminI18n } from "../../../admin/server";
import { DialogDemo } from "./dialog-demo";

export const generateMetadata = () => adminMetadata("design.title");

function Group({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <Card title={title} data-testid={testId}>
      <div className="flex flex-col gap-5">{children}</div>
    </Card>
  );
}

/**
 * Appearance: the wedding's theme (preset, fonts, shape, spacing, colours and their contrast), the
 * ready-made themes side by side, then every component in every variant, in the wedding's theme.
 * The catalogue of the components and the place where couples will choose their theme (phase 6).
 */
export default async function DesignPage() {
  const { t, wedding } = await getAdminI18n();
  const theme = wedding.theme;
  const ratio = (value: number) => value.toFixed(1);
  const sample = (key: string, vars?: Record<string, string | number>) => t(`design.sample.${key}`, vars);

  return (
    <>
      <PageTitle title={t("design.title")} intro={t("design.intro")} />
      <div className="flex flex-col gap-8">
        <section aria-labelledby="design-current" className="flex flex-col gap-4" data-testid="design-current">
          <Heading level={2} size="subsection" id="design-current">
            {t("design.current")}
          </Heading>
          <Text tone="muted">{t("design.currentHint")}</Text>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                <dt className="text-muted">{t("design.preset")}</dt>
                <dd className="font-semibold" data-testid="design-preset">
                  {t(`design.preset.${theme.preset}`)}
                </dd>
                <dt className="text-muted">{t("design.fontDisplay")}</dt>
                <dd className="font-display text-xl">{t(`design.font.${theme.fonts.display}`)}</dd>
                <dt className="text-muted">{t("design.fontBody")}</dt>
                <dd>{t(`design.font.${theme.fonts.body}`)}</dd>
                <dt className="text-muted">{t("design.shape")}</dt>
                <dd>{t(`design.shape.${theme.shape}`)}</dd>
                <dt className="text-muted">{t("design.spacing")}</dt>
                <dd>{t(`design.spacingValue.${theme.spacing}`)}</dd>
              </dl>
            </Card>
            <Card title={t("design.colors")}>
              <ul className="grid gap-2 sm:grid-cols-2">
                {COLOR_TOKENS.map((token) => (
                  <li key={token} className="flex items-center gap-3">
                    <span aria-hidden="true" className="size-8 shrink-0 rounded-field border border-border" style={{ background: theme.colors[token] }} />
                    <span>
                      {t(`design.color.${token}`)} <code className="text-sm text-muted">{theme.colors[token]}</code>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          <Card title={t("design.contrast")}>
            <Text tone="muted" size="sm" className="mb-4">
              {t("design.contrastHint")}
            </Text>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" data-testid="design-contrast">
              {CONTRAST_PAIRS.map(([fg, bg, min]) => {
                const value = contrastRatio(theme.colors[fg], theme.colors[bg]);
                return (
                  <li key={`${fg}-${bg}`} className="flex items-center gap-3">
                    {/* A large sample of the pair (large text: 3:1 is enough for the decorative pairs). */}
                    <span aria-hidden="true" className="inline-flex size-11 shrink-0 items-center justify-center rounded-field border border-border font-display text-2xl font-bold" style={{ background: theme.colors[bg], color: theme.colors[fg] }}>
                      Aa
                    </span>
                    <span className="flex-1">
                      {t("design.contrastPair", { fg: t(`design.color.${fg}`), bg: t(`design.color.${bg}`) })}
                      <span className="block text-sm text-muted tabular-nums">
                        {ratio(value)}:1{value >= min ? ` · ${t("design.contrastOk")}` : null}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>

        <section aria-labelledby="design-presets" className="flex flex-col gap-4">
          <Heading level={2} size="subsection" id="design-presets">
            {t("design.presets")}
          </Heading>
          <Text tone="muted">{t("design.presetsHint")}</Text>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="design-presets">
            {PRESET_IDS.map((id) => (
              // Each preview carries its own theme: the same components, other tokens.
              <li key={id} style={themeStyle(resolveTheme({ preset: id })) as CSSProperties} className="overflow-hidden rounded-card border border-border bg-background font-body text-text">
                <div className="flex items-center justify-between gap-2 bg-primary px-4 py-3 text-on-primary">
                  <span className="font-display text-xl">{t(`design.preset.${id}`)}</span>
                  {id === theme.preset ? <Badge className="border-accent bg-primary text-on-primary">{t("design.inUse")}</Badge> : null}
                </div>
                <div className="flex flex-col gap-3 p-4">
                  <Eyebrow>{sample("eyebrow")}</Eyebrow>
                  <p className="font-display text-2xl">{sample("display")}</p>
                  <Text tone="muted" size="sm">
                    {sample("muted")}
                  </Text>
                  {/* The look of the buttons, not buttons: nothing to press in a preview. */}
                  <div className="flex flex-wrap gap-2">
                    <span className={buttonClass({ size: "sm" })}>{sample("primary")}</span>
                    <span className={buttonClass({ size: "sm", variant: "outline" })}>{sample("outline")}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="design-components" className="flex flex-col gap-4" data-testid="design-components">
          <Heading level={2} size="subsection" id="design-components">
            {t("design.components")}
          </Heading>
          <Text tone="muted">{t("design.componentsHint")}</Text>
          <div className="grid gap-6 xl:grid-cols-2">
            <Group title={t("design.buttons")} testId="design-buttons">
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button">{sample("primary")}</Button>
                <Button type="button" variant="secondary">
                  {sample("secondary")}
                </Button>
                <Button type="button" variant="outline">
                  {sample("outline")}
                </Button>
                <Button type="button" variant="ghost">
                  {sample("ghost")}
                </Button>
                <Button type="button" disabled>
                  {sample("disabled")}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="sm" caps>
                  {sample("primary")}
                </Button>
                <Button type="button" size="sm" variant="secondary" caps>
                  {sample("secondary")}
                </Button>
                <Button type="button" size="lg">
                  {sample("primary")}
                </Button>
              </div>
              <div className="flex flex-col gap-3 rounded-card bg-primary p-5 text-on-primary">
                <p className="text-sm">{t("design.onPrimary")}</p>
                <div className="flex flex-wrap gap-3">
                  <Button type="button" variant="framed" size="lg">
                    {sample("framed")}
                  </Button>
                </div>
              </div>
            </Group>

            <Group title={t("design.typography")}>
              <Eyebrow>{sample("eyebrow")}</Eyebrow>
              <p className="font-display text-5xl leading-tight">{sample("display")}</p>
              <p className="font-display text-4xl leading-tight">{sample("heading")}</p>
              <p className="font-display text-3xl">{sample("section")}</p>
              <Text size="lead">{sample("text")}</Text>
              <Text tone="muted">{sample("muted")}</Text>
              <p>
                <TextLink href="/admin/design">{sample("link")}</TextLink>
              </p>
            </Group>

            <Group title={t("design.forms")}>
              <Field label={sample("field")} hint={sample("fieldHint")}>
                {(control) => <Input {...control} name="sample-field" />}
              </Field>
              <Field label={sample("fieldError")} error={sample("errorText")}>
                {(control) => <Input {...control} name="sample-error" defaultValue="—" />}
              </Field>
              <Field label={sample("select")}>
                {(control) => (
                  <Select {...control} name="sample-select">
                    {[1, 2, 3].map((n) => (
                      <option key={n}>{sample("option", { n })}</option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label={sample("textarea")}>{(control) => <Textarea {...control} name="sample-textarea" />}</Field>
              <Checkbox name="sample-checkbox" label={sample("checkbox")} />
              <ChoiceGroup legend={sample("choices")}>
                <Choice name="sample-choice" value="yes" label={sample("yes")} defaultChecked />
                <Choice name="sample-choice" value="no" label={sample("no")} />
              </ChoiceGroup>
            </Group>

            <Group title={t("design.feedback")}>
              <Notice>{sample("info")}</Notice>
              <Notice tone="success">{sample("success")}</Notice>
              {/* An example, not a live warning: shown with the look of one, without the alert role. */}
              <Notice tone="warning" role="note">
                {sample("warning")}
              </Notice>
              <div className="flex flex-wrap gap-2">
                <Badge>{sample("badge")}</Badge>
                <Badge tone="good">{sample("badge")}</Badge>
                <Badge tone="muted">{sample("badge")}</Badge>
                <Badge tone="accent">{sample("badge")}</Badge>
              </div>
            </Group>

            <Group title={t("design.cards")}>
              <Card title={sample("card")} className="bg-background">
                <Text>{sample("text")}</Text>
              </Card>
              <EmptyState>{sample("empty")}</EmptyState>
              <div className="grid gap-4 sm:grid-cols-2">
                <Stat label={sample("stat")} value={42} hint={sample("statHint")} />
                <div className="rounded-card bg-primary p-6">
                  <Card tone="framed" padding="md" className="text-center">
                    <p className="font-display text-2xl">{sample("display")}</p>
                  </Card>
                </div>
              </div>
            </Group>

            <Group title={t("design.table")}>
              <Table>
                <THead>
                  <tr>
                    {[1, 2, 3].map((n) => (
                      <Th key={n}>{sample("col", { n })}</Th>
                    ))}
                  </tr>
                </THead>
                <TBody>
                  {[1, 2].map((row) => (
                    <tr key={row}>
                      {[1, 2, 3].map((n) => (
                        <Td key={n}>{sample("cell", { n: (row - 1) * 3 + n })}</Td>
                      ))}
                    </tr>
                  ))}
                </TBody>
              </Table>
            </Group>

            <Group title={t("design.dialog")}>
              <div className={containerClass("prose", "px-0")}>
                <DialogDemo labels={{ open: sample("openDialog"), title: sample("dialogTitle"), text: sample("dialogText"), close: sample("close") }} />
              </div>
            </Group>
          </div>
        </section>
      </div>
    </>
  );
}
