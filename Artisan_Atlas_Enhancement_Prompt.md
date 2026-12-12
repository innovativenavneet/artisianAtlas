# GlobalCraft TradeDesk — Website Enhancement Prompt

## Instructions to the Integrated LLM

Improve the existing **GlobalCraft TradeDesk** application by implementing the changes below. Work within the current codebase, design system, routing, and technology stack. **Do not rebuild the project from scratch or remove existing working features.** First inspect the current pages, components, assets, data models, and navigation, then make targeted improvements.

The website should feel like a polished, image-rich, Etsy-inspired artisan marketplace with a premium international B2B sourcing experience. Keep the current bright, warm visual direction, responsive layouts, and consistent UI.

## 1. Populate “Explore the Craft” with Product Images and Realistic Catalog Data

- Add attractive reference images for every product displayed for sale.
- Ensure every product card and product detail page has a relevant image that accurately represents the product category.
- Include a balanced catalog of Indian artisan-made products, such as:
  - Handcrafted furniture and seating
  - Rugs, carpets, and textiles
  - Lighting and lamps
  - Ceramic and decorative objects
  - Wooden crafts and accessories
  - Wall art and handcrafted home décor
- Provide complete, consistent sample product data: product name, category, artisan or workshop, short description, materials, dimensions where relevant, customization options, indicative price or price range, minimum order quantity for B2B, lead time, and image.
- Use suitable image assets from the project's existing assets or reliable image sources. Avoid broken links, unrelated images, repeated placeholder images, or blank image containers.
- Make product cards clickable and ensure product detail pages show meaningful information and clear actions such as **Request a Quote**, **Customize**, or **Add to Sourcing Brief**.
- Clearly label any sample or indicative prices as estimates rather than confirmed supplier quotes.

## 2. Complete the “Objects with Story” Page

The page must not be empty. Build a rich editorial/storytelling experience featuring artisan-made products and the stories behind them.

For each featured object, include:
- Product image
- Object name and craft category
- Origin or craft region in India, when known in the sample data
- Materials and techniques
- Short story describing its inspiration, craft, or making process
- Artisan/workshop attribution
- Link to view the object or request a custom version

Use believable, clearly identified demo content. Do not invent claims about real artisans, certifications, sustainability, or heritage provenance. If the content is fictional sample data, present it as illustrative marketplace content.

## 3. Populate “Meet Our Artisan Partners”

Create a complete artisan directory instead of an empty page.

Each artisan/workshop profile should include:
- Profile image or workshop/craft image
- Artisan or workshop name
- Craft specialization
- Region or city
- Short introduction and story
- Materials and techniques
- Product examples
- Customization and B2B capabilities
- Indicative production lead time or capacity, where available as demo data
- **Explore Products** and **Send a Sourcing Request** actions

Add multiple diverse sample profiles covering different craft categories and regions. Clearly mark demo profiles as sample content and do not imply they are verified real suppliers.

Include useful filtering/search options such as craft category, product type, and region. Ensure filters work with the displayed data.

## 4. Create a Distinctive GlobalCraft Logo

- Create and integrate a professional brand logo for **GlobalCraft TradeDesk**.
- The logo should communicate Indian craftsmanship, global trade, connection, and trust without looking overly traditional or cluttered.
- Use a clean, modern, memorable symbol with a readable wordmark.
- Ensure it works in the desktop header, mobile navigation, footer, and favicon/app icon contexts.
- Match the existing bright Etsy-inspired visual system: warm white/cream backgrounds, charcoal text, and orange accent color.
- Use a scalable SVG or another crisp asset format where possible.
- Do not use a generic text-only placeholder or an unrelated third-party logo.

## 5. Populate Every Navigation Page with Valuable Content

Audit **every item in the main navigation, footer navigation, and relevant secondary navigation**.

For each route:
- Ensure the page loads correctly and has a clear page title, introduction, and useful content.
- Remove empty states that appear unintentionally.
- Add relevant images, cards, sections, sample data, and calls to action where appropriate.
- Keep page layouts and visual styling consistent across the application.
- Make sure links, buttons, tabs, filters, and forms work.
- Provide intentional empty states only when the user has no data, with a helpful explanation and a relevant next action.
- Check for broken routes, dead links, missing content, and placeholder text such as “Coming soon” unless it is genuinely necessary.

The navigation should offer meaningful marketplace value, not just a collection of empty pages. Add helpful content such as featured collections, craft categories, artisan spotlights, sourcing guidance, buyer resources, order tracking, quotes, and relevant account/dashboard information according to the existing site structure.

## 6. Make the AI Custom Sourcing Assistant the Guided Entry Point

Revise the custom sourcing journey so users cannot bypass the AI-led intake by directly navigating to later custom-order steps.

### Required flow
1. A user clicks **Start Custom Sourcing**, **Request a Custom Brief**, or a related custom sourcing CTA.
2. Open the AI sourcing experience as a guided modal, drawer, or dedicated entry screen.
3. The AI asks the user to describe what they want in natural language—for example, a furniture piece, carpet, lighting product, décor item, or a project requirement.
4. The user submits their **first prompt**.
5. At this point, require the user to **sign up or log in before continuing**. Preserve their initial prompt through the authentication process.
6. After successful sign-up/login, the AI resumes using the saved prompt and guides the user through any missing details.
7. The AI turns the request into a structured sourcing brief, including fields such as product type, design/style, dimensions, materials, quantity, budget, destination country, customization requirements, and target timeline.
8. The user can review and edit the structured brief before submitting it.
9. The AI may suggest suitable categories, products, or artisan partners based on the brief.
10. The user submits the brief and receives a clear confirmation or next step, such as quote preparation or artisan review.

### Access and navigation rules
- Do not allow users to directly open later custom-brief steps or quote-request screens without completing the required AI intake and authentication flow.
- Protect relevant custom sourcing routes with appropriate route guards.
- If an unauthenticated user opens a protected route, redirect them into the AI sourcing entry flow rather than a confusing blank page or an inaccessible form.
- Preserve the user's prompt and progress across sign-up/login and page refresh where appropriate.
- Do not force sign-up merely to browse the catalog or read public artisan/story pages. Authentication should be required when the user submits their first AI sourcing prompt and wants to continue with personalized sourcing.
- Provide clear back, close, resume, and edit controls without losing the user's work.

### AI behavior
- The AI should understand natural-language requests and ask concise follow-up questions only when needed.
- It should convert the request into a structured brief and explain the extracted details to the user.
- It may recommend products or artisan categories, but must not invent confirmed supplier availability, final prices, shipping fees, or delivery commitments.
- Treat generated pricing and supplier matches as estimates or suggestions until confirmed by an artisan or platform workflow.
- If the AI service is unavailable, show a graceful fallback that preserves the prompt and allows the user to continue with a guided structured brief after authentication.

## 7. Improve the Navigation with More Useful Content

- Review the current navbar and footer labels and ensure each destination offers clear value.
- Keep the navigation uncluttered, intuitive, and responsive.
- Highlight useful discovery destinations such as **Explore the Craft**, **Objects with Story**, **Artisan Partners**, and **Custom Sourcing**.
- Include buyer-oriented destinations such as sourcing requests, quotes, orders, and account access where relevant.
- Use dropdowns or grouped navigation only when they improve clarity.
- Ensure mobile navigation is fully functional and all routes are accessible.

## 8. Replace the Permanent “AI Assistant” Navbar Item with an AI Pop-Up

- Remove the permanent **AI Assistant** text item from the main navbar.
- Add a discreet but visible floating AI/chat launcher, preferably in the bottom-right corner.
- Clicking it should open a polished chat pop-up, drawer, or modal without navigating away from the current page.
- The pop-up should retain context from the current page when appropriate. For example, on a product page, the user should be able to ask about that product or start a custom sourcing request.
- Include a clear welcome message, suggested prompts, text input, send button, loading state, response state, and close/minimize controls.
- On mobile, the chat should fit the viewport and remain easy to close and use.
- The chat should be able to launch the guided custom sourcing flow. When the user submits their first custom sourcing prompt, trigger the sign-up/login requirement described in Section 6.
- Do not make the launcher obstruct important buttons, product content, or navigation.

## 9. Functional and Technical Requirements

- Reuse the project's existing stack, components, styling conventions, and routing system.
- Inspect the code before making changes and avoid unnecessary dependency additions.
- Use centralized, consistent sample data for products, artisan profiles, stories, and collections rather than duplicating hardcoded content across pages.
- Ensure image loading has appropriate fallbacks and accessible alt text.
- Ensure all forms validate inputs and provide useful success/error feedback.
- Make interactive elements functional—not decorative.
- Maintain responsive behavior for desktop, tablet, and mobile.
- Follow accessibility basics: keyboard navigation, visible focus states, readable contrast, labels, and accessible modal controls.
- Preserve existing authentication and backend integrations. Do not expose API keys or secrets in frontend code.
- If a feature requires backend functionality that is not currently available, implement a safe mock/demo interaction and clearly structure it for future backend integration. Do not falsely display a mock action as a completed real transaction.
- Do not alter Stripe payment behavior unless necessary for the requested user journey; preserve existing Stripe integration and payment safeguards.

## 10. Acceptance Checklist

Before considering the task complete, verify that:

- [ ] Every product in Explore the Craft has a relevant image and useful product data.
- [ ] Objects with Story contains complete story cards and detail content.
- [ ] Meet Our Artisan Partners contains populated profiles and working filters/actions.
- [ ] A distinctive GlobalCraft logo is integrated in header, mobile view, footer, and favicon context.
- [ ] Every navigation route contains useful content and no unintended blank pages.
- [ ] Custom sourcing begins with an AI prompt.
- [ ] Sign-up/login is triggered after the user's first AI sourcing prompt and before the AI continues.
- [ ] The initial prompt is preserved through authentication.
- [ ] Users cannot bypass the guided AI custom sourcing intake by directly opening later steps.
- [ ] The AI can structure and customize a sourcing brief from the user's natural-language request.
- [ ] The AI Assistant is a floating pop-up rather than a permanent navbar item.
- [ ] The pop-up works across pages and on mobile.
- [ ] All important buttons, links, forms, filters, and routes are tested.
- [ ] Existing functionality and Stripe integration remain intact.

**Deliver the changes in the existing application, not just a design mockup. After implementation, provide a concise summary of updated pages, interactions, and any remaining mock/demo-only functionality.**
