-- Create SitecoreAI Project with 5 Populated Surveys
-- Run this in Supabase SQL Editor after authenticating

-- First, get or create the user (replace with your actual user email)
DO $$
DECLARE
    v_user_id UUID;
    v_project_id UUID;
BEGIN
    -- Get the first admin user (or specify your email)
    SELECT id INTO v_user_id FROM public.profiles WHERE is_admin = true LIMIT 1;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'No admin user found. Please create an admin user first.';
    END IF;

    -- Create the SitecoreAI project
    INSERT INTO public.projects (user_id, name, description, status, progress, current_stage)
    VALUES (
        v_user_id,
        'SitecoreAI Platform Launch',
        'Strategic messaging research for SitecoreAI announcement at Symposium 2025 - Agentic Studio, unified DXP, and AI-first digital experiences',
        'active',
        45,
        'research'
    )
    RETURNING id INTO v_project_id;

    -- Create research_data entry with 5 comprehensive surveys
    INSERT INTO public.research_data (project_id, survey_data, responses, insights)
    VALUES (
        v_project_id,
        jsonb_build_object(
            'surveys', jsonb_build_array(
                -- SURVEY 1: LEADERSHIP (C-Suite, VPs)
                jsonb_build_object(
                    'id', '1',
                    'title', 'Executive Leadership Survey - SitecoreAI Strategic Vision',
                    'description', 'Understanding C-suite perspectives on AI-first digital experience platforms, ROI expectations, and strategic positioning vs. Adobe, Optimizely, Contentful',
                    'audience', 'Executives (C-suite, VPs)',
                    'status', 'active',
                    'questions', jsonb_build_array(
                        jsonb_build_object(
                            'id', 'l1',
                            'text', 'What are your top 3 business priorities for digital experience in 2026?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Accelerate time-to-market for digital campaigns',
                                'Reduce total cost of ownership (TCO) for martech',
                                'Improve personalization and conversion rates',
                                'Modernize legacy systems to cloud/SaaS',
                                'Increase marketing team productivity',
                                'Better integration across martech stack',
                                'Prove and measure ROI of digital investments'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'l2',
                            'text', 'How do you currently view AI in your digital experience strategy?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Experimental/Nice to have', '2', '3', '4', '5 - Critical/Strategic imperative')
                        ),
                        jsonb_build_object(
                            'id', 'l3',
                            'text', 'What would make you confident in betting your digital future on an AI-first platform like SitecoreAI?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'l4',
                            'text', 'When evaluating Sitecore vs. Adobe Experience Cloud vs. Optimizely, what matters most?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Proven ROI and business outcomes',
                                'Ease of use for marketing teams',
                                'Total cost of ownership',
                                'AI capabilities and innovation',
                                'Vendor trust and partnership',
                                'Ecosystem and partner network',
                                'Migration path and risk mitigation'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'l5',
                            'text', 'The 371% ROI and 50% conversion lift from XM Cloud (Forrester TEI study) - does this type of proof point influence your platform decisions?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Not at all', '2', '3', '4', '5 - Absolutely critical')
                        ),
                        jsonb_build_object(
                            'id', 'l6',
                            'text', 'Sitecore Studio enables "Custom SaaS" - customization without losing cloud agility. How important is this vs. pure out-of-the-box SaaS?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'l7',
                            'text', 'What concerns you most about AI in marketing technology?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Data privacy and security',
                                'Brand safety and compliance',
                                'Transparency and control',
                                'Vendor lock-in with AI models',
                                'Team readiness and change management',
                                'Proving ROI and business value',
                                'Integration with existing systems'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'l8',
                            'text', 'Sitecore promises "never using your content to train shared AI models" - how important is this commitment?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Don''t care', '2', '3', '4', '5 - Deal-breaker if violated')
                        )
                    )
                ),

                -- SURVEY 2: PROSPECTS (Evaluating Sitecore)
                jsonb_build_object(
                    'id', '2',
                    'title', 'Prospect Evaluation Survey - SitecoreAI Platform Assessment',
                    'description', 'Research for organizations evaluating SitecoreAI, understanding needs, pain points, competitive alternatives, and decision criteria',
                    'audience', 'Prospects (potential)',
                    'status', 'active',
                    'questions', jsonb_build_array(
                        jsonb_build_object(
                            'id', 'p1',
                            'text', 'What prompted you to evaluate new digital experience technology?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Current platform end-of-life or declining support',
                                'Need better personalization and AI capabilities',
                                'Too slow to launch campaigns and experiences',
                                'Martech stack too complex and fragmented',
                                'High costs and poor ROI from current vendor',
                                'Lack of modern features (headless, composable)',
                                'Migration to cloud/SaaS mandate'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'p2',
                            'text', 'Which platforms are you actively evaluating? (select all)',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'SitecoreAI / Sitecore XM Cloud',
                                'Adobe Experience Manager / Experience Cloud',
                                'Optimizely CMS / DXP',
                                'Contentful',
                                'Acquia / Drupal',
                                'Bloomreach',
                                'Other composable/headless CMS'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'p3',
                            'text', 'The Agentic Studio offers 20 pre-built AI agents for campaigns, content, migration, testing - how compelling is this vs. generic AI copilots?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Not different', '2', '3', '4', '5 - Game-changer')
                        ),
                        jsonb_build_object(
                            'id', 'p4',
                            'text', 'What is your biggest fear about migrating to a new platform?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'p5',
                            'text', 'SitecoreAI Pathway promises 70% faster migrations using AI automation. How critical is migration speed/risk to your decision?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Not important', '2', '3', '4', '5 - Make or break factor')
                        ),
                        jsonb_build_object(
                            'id', 'p6',
                            'text', 'One contract, one platform unifying CMS, DAM, CDP, Personalize, Search - does this simplify your buying process?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Yes, massively - fewer vendors to manage',
                                'Somewhat - still need to validate each capability',
                                'Neutral - we prefer best-of-breed point solutions',
                                'No - creates vendor lock-in risk'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'p7',
                            'text', 'How do you feel about Sitecore''s shift to "AI-first" positioning vs. traditional DXP messaging?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'p8',
                            'text', 'What would convince you to choose SitecoreAI over Adobe or Optimizely?',
                            'type', 'text'
                        )
                    )
                ),

                -- SURVEY 3: CUSTOMERS (Current XM Cloud/XP users)
                jsonb_build_object(
                    'id', '3',
                    'title', 'Customer Insights Survey - SitecoreAI Evolution & Roadmap',
                    'description', 'Understanding current customer satisfaction, upgrade intentions, feature requests, and reactions to SitecoreAI announcement',
                    'audience', 'Customers (current)',
                    'status', 'active',
                    'questions', jsonb_build_array(
                        jsonb_build_object(
                            'id', 'c1',
                            'text', 'Which Sitecore product(s) are you currently using?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Sitecore XM Cloud',
                                'Sitecore XP (Experience Platform)',
                                'Sitecore Content Hub',
                                'Sitecore CDP & Personalize',
                                'Sitecore Search',
                                'Sitecore OrderCloud (Commerce)',
                                'Sitecore Send'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'c2',
                            'text', 'How do you feel about Sitecore XM Cloud being rebranded as "SitecoreAI"?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Excited - signals innovation and future-focus',
                                'Positive but cautious - want to see execution',
                                'Neutral - just a name change',
                                'Concerned - feels like distraction from core product',
                                'Confused - unsure what it means for me'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'c3',
                            'text', 'The automatic upgrade from XM Cloud to SitecoreAI (no migration, same contract) - what is your reaction?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'c4',
                            'text', 'Which Agentic Studio capabilities are you most excited to try?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Campaign planning and briefing agents',
                                'Content creation and optimization agents',
                                'Personalization recommendation agents',
                                'Testing and experimentation agents',
                                'Content migration and transformation agents',
                                'Brand compliance and guidelines agents',
                                'Custom agent builder (no-code workflows)'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'c5',
                            'text', 'Getting baseline entitlements to CDP, Personalize, Search, DAM with SitecoreAI - how valuable is this unified access?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Not valuable', '2', '3', '4', '5 - Extremely valuable')
                        ),
                        jsonb_build_object(
                            'id', 'c6',
                            'text', 'What has been your biggest frustration with Sitecore to date?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'c7',
                            'text', 'How important is Sitecore Studio''s ability to customize and extend SaaS (vs. pure out-of-box only)?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Don''t need it', '2', '3', '4', '5 - Critical for our business')
                        ),
                        jsonb_build_object(
                            'id', 'c8',
                            'text', 'Would you recommend Sitecore to a peer?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - No way', '2', '3', '4', '5 - Absolutely')
                        ),
                        jsonb_build_object(
                            'id', 'c9',
                            'text', 'What one thing would make SitecoreAI indispensable for your team?',
                            'type', 'text'
                        )
                    )
                ),

                -- SURVEY 4: ANALYSTS (Gartner, Forrester, etc.)
                jsonb_build_object(
                    'id', '4',
                    'title', 'Analyst Briefing Survey - SitecoreAI Market Positioning',
                    'description', 'Industry analyst perspectives on Sitecore''s AI strategy, competitive positioning, market trends, and vendor viability',
                    'audience', 'Analysts',
                    'status', 'active',
                    'questions', jsonb_build_array(
                        jsonb_build_object(
                            'id', 'a1',
                            'text', 'How would you characterize Sitecore''s strategic direction with SitecoreAI?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Bold innovation - leading the AI-first DXP category',
                                'Smart evolution - natural progression of XM Cloud',
                                'Necessary catch-up - responding to Adobe/Optimizely AI',
                                'Risky pivot - unclear differentiation',
                                'Too early to tell - need to see execution'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'a2',
                            'text', 'Sitecore positions as "AI-first DXP" vs. Adobe''s "Experience Cloud" vs. Optimizely''s "Opal AI" - where does this positioning land?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'a3',
                            'text', 'How important is "agentic AI" vs. traditional "copilot AI" in the DXP market?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Marketing hype', '2', '3', '4', '5 - Fundamental shift')
                        ),
                        jsonb_build_object(
                            'id', 'a4',
                            'text', 'What is Sitecore''s biggest competitive advantage?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'AI innovation and Agentic Studio',
                                'Unified platform (no stitched acquisitions)',
                                'Partner ecosystem and community',
                                'Customization via Sitecore Studio',
                                'Microsoft Azure foundation and partnership',
                                'Pricing and simplified licensing',
                                'Migration tools and customer success'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'a5',
                            'text', 'What is Sitecore''s biggest weakness or risk?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'a6',
                            'text', 'The claim "never using customer content to train AI models" - is this a meaningful differentiator?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Yes - major trust and compliance advantage',
                                'Somewhat - matters for regulated industries',
                                'Neutral - all vendors will have to do this',
                                'No - customers don''t care about this'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'a7',
                            'text', 'How do you rate Sitecore''s viability as a long-term strategic vendor?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - High risk', '2', '3', '4', '5 - Very stable')
                        ),
                        jsonb_build_object(
                            'id', 'a8',
                            'text', 'What market trend should Sitecore prioritize in their 2026 roadmap?',
                            'type', 'text'
                        )
                    )
                ),

                -- SURVEY 5: PARTNERS (Implementation partners, agencies)
                jsonb_build_object(
                    'id', '5',
                    'title', 'Partner Ecosystem Survey - SitecoreAI Opportunities',
                    'description', 'Partner perspectives on SitecoreAI market opportunity, practice development, Sitecore Studio monetization, and competitive dynamics',
                    'audience', 'Partners',
                    'status', 'active',
                    'questions', jsonb_build_array(
                        jsonb_build_object(
                            'id', 'pr1',
                            'text', 'What type of partner are you?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Full-service digital agency',
                                'Sitecore-specialized implementation partner',
                                'System integrator (SI)',
                                'Technology/ISV partner',
                                'Strategic consultancy',
                                'Managed services provider'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'pr2',
                            'text', 'How does the SitecoreAI announcement impact your practice and go-to-market?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'pr3',
                            'text', 'Sitecore Studio Marketplace enables you to build, monetize, and distribute custom agents and apps - how compelling is this opportunity?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - Not interested', '2', '3', '4', '5 - Game-changing revenue opportunity')
                        ),
                        jsonb_build_object(
                            'id', 'pr4',
                            'text', 'Which Sitecore Studio opportunities are most interesting for your practice?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Building industry-specific AI agents',
                                'Creating custom connectors to other platforms',
                                'Developing vertical solution accelerators',
                                'Offering managed Agentic Studio services',
                                'Migration and modernization services',
                                'Training and enablement services',
                                'Ongoing AI optimization and tuning'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'pr5',
                            'text', 'The Partner Challenge at Symposium showcased solutions like "Sense Agent" (sentiment analysis) and "FigCore" (Figma to Sitecore). Will you build similar innovations?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Yes - already planning to build Studio solutions',
                                'Likely - exploring ideas and use cases',
                                'Maybe - need to see customer demand first',
                                'Unlikely - will focus on services only',
                                'No - not part of our strategy'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'pr6',
                            'text', 'How do you position SitecoreAI vs. Adobe vs. Optimizely to clients?',
                            'type', 'text'
                        ),
                        jsonb_build_object(
                            'id', 'pr7',
                            'text', 'SitecoreAI Pathway (70% faster migrations) - does this create more migration project opportunities for you?',
                            'type', 'scale',
                            'options', jsonb_build_array('1 - No change', '2', '3', '4', '5 - Major new opportunity')
                        ),
                        jsonb_build_object(
                            'id', 'pr8',
                            'text', 'What support do you need most from Sitecore to succeed with SitecoreAI?',
                            'type', 'multiple-choice',
                            'options', jsonb_build_array(
                                'Technical training and certifications',
                                'Sales enablement and co-selling support',
                                'Marketing development funds (MDF)',
                                'Early access to roadmap and betas',
                                'Customer success playbooks',
                                'Studio development tools and documentation',
                                'Better partner margins and incentives'
                            )
                        ),
                        jsonb_build_object(
                            'id', 'pr9',
                            'text', 'What is your biggest concern about the SitecoreAI launch?',
                            'type', 'text'
                        )
                    )
                )
            )
        ),
        '[]'::jsonb,
        '[]'::jsonb
    );

    RAISE NOTICE 'Successfully created SitecoreAI project with ID: %', v_project_id;
    RAISE NOTICE 'Created 5 comprehensive surveys for Leadership, Prospects, Customers, Analysts, and Partners';

END $$;
