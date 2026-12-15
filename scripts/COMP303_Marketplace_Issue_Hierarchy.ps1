# COMP303 Online Marketplace - GitHub issue hierarchy
# Generated from COMP303_Online_Marketplace_Lean_Delivery_Plan.docx
#
# IMPORTANT
# 1. Replace $ProjectName and $Milestone with their exact GitHub values.
# 2. Run the preview calls first.
# 3. Remove -PreviewOnly only after the preview is correct.
# 4. Re-running creation calls creates duplicate issues.

$Repository = gh repo view --json nameWithOwner --jq '.nameWithOwner'
$ProjectName = 'G2303_OnlineMarketplace'
$StoryPointField = 'Estimate'

$FoundationStories = [ordered]@{
    'US00 - Establish the integrated platform' = @{
        WorkPackages = [ordered]@{
            'US00-WP01 - Repository and contracts' = @{
                Tasks = [ordered]@{
                    'Create the four-project repository structure' = 2
                    'Document startup order, ports, and service names' = 1
                    'Define the base API error format and environment template' = 2
                    'Configure the agreed branch protections' = 1
                }
            }
            'US00-WP02 - Discovery and configuration' = @{
                Tasks = [ordered]@{
                    'Create and configure the Eureka discovery server' = 3
                    'Register both microservices with Eureka' = 2
                    'Externalize service URLs and secrets' = 2
                    'Verify service-name discovery' = 2
                }
            }
            'US00-WP03 - Microservice foundations' = @{
                Tasks = [ordered]@{
                    'Create both Spring WebFlux microservice projects' = 3
                    'Configure Reactive MongoDB in Microservice 1' = 3
                    'Create shared validation and error-response patterns' = 2
                    'Add initial health endpoints' = 1
                }
            }
            'US00-WP04 - Client foundations' = @{
                Tasks = [ordered]@{
                    'Create the React application shell' = 2
                    'Configure the React API client base URL' = 1
                    'Create the initial navigation shell' = 2
                    'Configure cross-origin access safely' = 2
                }
            }
            'US00-WP05 - Foundation verification' = @{
                Tasks = [ordered]@{
                    'Run a clean-clone startup test' = 2
                    'Capture Eureka registration and health evidence' = $null
                    'Correct the foundation README instructions' = $null
                    'Verify and merge the story into develop' = $null
                }
            }
        }
    }
}

$RequiredStories = [ordered]@{
    # 'US01 - Manage seller profiles' = @{
    #     WorkPackages = [ordered]@{
    #         'US01-WP01 - Seller story contract' = @{
    #             Tasks = [ordered]@{
    #                 'Confirm Seller fields and validation rules' = 1
    #                 'Define response codes and sample payloads' = 1
    #                 'Define seller ownership and authorization rules' = 2
    #             }
    #         }
    #         'US01-WP02 - Seller marketplace service' = @{
    #             Tasks = [ordered]@{
    #                 'Implement the Seller MongoDB document and repository' = 2
    #                 'Implement reactive Seller service rules' = 3
    #                 'Implement Seller REST CRUD endpoints' = 3
    #                 'Add Seller service and controller tests' = 3
    #             }
    #         }
    #         'US01-WP03 - Seller Thymeleaf workflow' = @{
    #             Tasks = [ordered]@{
    #                 'Create Seller list and detail pages' = 2
    #                 'Create Seller create and edit forms' = 3
    #                 'Implement delete or deactivate actions' = 2
    #                 'Display validation and business errors' = 2
    #             }
    #         }
    #         'US01-WP04 - Seller gateway and React' = @{
    #             Tasks = [ordered]@{
    #                 'Implement Seller WebClient integration in Microservice 2' = 3
    #                 'Create React Seller list and detail views' = 2
    #                 'Create React Seller create and edit forms' = 3
    #                 'Implement React delete or deactivate workflow' = 2
    #             }
    #         }
    #         'US01-WP05 - Seller story wrap-up' = @{
    #             Tasks = [ordered]@{
    #                 'Run Seller Postman CRUD and negative cases' = 2
    #                 'Verify Seller role and ownership restrictions' = 2
    #                 'Capture Seller UI and API evidence' = $null
    #                 'Run the integrated Seller acceptance test' = $null
    #             }
    #         }
    #     }
    # }

    # 'US02 - Manage products and inventory' = @{
    #     WorkPackages = [ordered]@{
    #         'US02-WP01 - Product story contract' = @{
    #             Tasks = [ordered]@{
    #                 'Confirm Product fields and enum values' = 1
    #                 'Define product search and filter contracts' = 2
    #                 'Define seller relationship and authorization examples' = 2
    #             }
    #         }
    #         'US02-WP02 - Product marketplace service' = @{
    #             Tasks = [ordered]@{
    #                 'Implement the Product document and reactive repository' = 2
    #                 'Implement seller-existence and ownership checks' = 3
    #                 'Implement price, quantity, availability, and status rules' = 3
    #                 'Implement Product REST CRUD and reactive tests' = 5
    #             }
    #         }
    #         'US02-WP03 - Product Thymeleaf workflow' = @{
    #             Tasks = [ordered]@{
    #                 'Create Product CRUD and detail pages' = 3
    #                 'Add seller, name, and category filtering' = 3
    #                 'Display inventory and availability status' = 2
    #                 'Display validation and business errors' = 2
    #             }
    #         }
    #         'US02-WP04 - Product gateway and React' = @{
    #             Tasks = [ordered]@{
    #                 'Proxy Product endpoints through Microservice 2' = 3
    #                 'Create the React product catalogue and detail views' = 3
    #                 'Create seller Product forms' = 3
    #                 'Implement quantity and status controls' = 2
    #             }
    #         }
    #         'US02-WP05 - Product story wrap-up' = @{
    #             Tasks = [ordered]@{
    #                 'Test invalid price, quantity, and seller cases' = 2
    #                 'Verify seller authorization and inventory consistency' = 2
    #                 'Capture Product screenshots and API evidence' = $null
    #                 'Update the Product contract and demo notes' = $null
    #             }
    #         }
    #     }
    # }

    # 'US03 - Discover products' = @{
    #     WorkPackages = [ordered]@{
    #         'US03-WP01 - Product discovery contract' = @{
    #             Tasks = [ordered]@{
    #                 'Define discovery query parameters and result fields' = 2
    #                 'Define empty-result and unavailable-product behaviour' = 1
    #                 'Define the product-card data contract' = 1
    #             }
    #         }
    #         'US03-WP02 - Reactive product queries' = @{
    #             Tasks = [ordered]@{
    #                 'Implement name, category, and seller repository queries' = 3
    #                 'Compose discovery results using reactive operators' = 3
    #                 'Add discovery query tests' = 3
    #             }
    #         }
    #         'US03-WP03 - Thymeleaf product catalogue' = @{
    #             Tasks = [ordered]@{
    #                 'Create the Thymeleaf product catalogue and details pages' = 3
    #                 'Create seller and search-filter views' = 2
    #                 'Create empty-state and error messages' = 1
    #             }
    #         }
    #         'US03-WP04 - Gateway and React catalogue' = @{
    #             Tasks = [ordered]@{
    #                 'Forward discovery queries through WebClient' = 2
    #                 'Implement React search and filter state' = 3
    #                 'Create React product cards or table and detail view' = 3
    #                 'Handle loading, empty, and error states' = 2
    #             }
    #         }
    #         'US03-WP05 - Discovery story wrap-up' = @{
    #             Tasks = [ordered]@{
    #                 'Verify successful and empty discovery results' = 2
    #                 'Verify discontinued-product behaviour' = 2
    #                 'Verify unavailable-service behaviour' = 2
    #                 'Capture discovery acceptance evidence' = $null
    #             }
    #         }
    #     }
    # }

    # 'US04 - Manage customer profiles' = @{
    #     WorkPackages = [ordered]@{
    #         'US04-WP01 - Customer story contract' = @{
    #             Tasks = [ordered]@{
    #                 'Confirm Customer fields and validation rules' = 1
    #                 'Define Customer permissions and ownership rules' = 2
    #                 'Create Customer sample payloads' = 1
    #             }
    #         }
    #         'US04-WP02 - Customer marketplace service' = @{
    #             Tasks = [ordered]@{
    #                 'Implement the Customer document and repository' = 2
    #                 'Implement reactive Customer service and validation' = 3
    #                 'Implement Customer REST CRUD endpoints' = 3
    #                 'Implement duplicate-email policy and tests' = 3
    #             }
    #         }
    #         'US04-WP03 - Customer Thymeleaf workflow' = @{
    #             Tasks = [ordered]@{
    #                 'Create the Customer registration form' = 2
    #                 'Create admin Customer list and detail pages' = 2
    #                 'Create the Customer edit form' = 2
    #                 'Display validation and business errors' = 2
    #             }
    #         }
    #         'US04-WP04 - Customer gateway and React' = @{
    #             Tasks = [ordered]@{
    #                 'Implement Customer WebClient integration' = 3
    #                 'Create React registration and profile screens' = 3
    #                 'Create React Customer detail and edit screens' = 3
    #             }
    #         }
    #         'US04-WP05 - Customer story wrap-up' = @{
    #             Tasks = [ordered]@{
    #                 'Run positive and negative Customer tests' = 2
    #                 'Verify Customer ownership restrictions' = 2
    #                 'Capture Customer screenshots and API evidence' = $null
    #                 'Update Customer documentation and contribution evidence' = $null
    #             }
    #         }
    #     }
    # }

    # 'US05 - Place an order safely' = @{
    #     WorkPackages = [ordered]@{
    #         'US05-WP01 - Order contract and rule design' = @{
    #             Tasks = [ordered]@{
    #                 'Define Order and OrderItem snapshot fields' = 2
    #                 'Define the order request and response DTOs' = 2
    #                 'Define total-calculation and stock-failure rules' = 2
    #                 'Document the stock consistency approach' = 2
    #             }
    #         }
    #         'US05-WP02 - Reactive order engine' = @{
    #             Tasks = [ordered]@{
    #                 'Retrieve and validate the Customer and Products reactively' = 3
    #                 'Validate requested quantities against current stock' = 3
    #                 'Calculate trusted line totals and order total' = 3
    #                 'Update inventory and save the Order without blocking' = 5
    #                 'Add reactive order-engine tests' = 5
    #             }
    #         }
    #         'US05-WP03 - Microservice 1 order interfaces' = @{
    #             Tasks = [ordered]@{
    #                 'Implement the REST order-placement endpoint' = 3
    #                 'Create the Thymeleaf order form and result page' = 3
    #                 'Return clear order business errors' = 2
    #             }
    #         }
    #         'US05-WP04 - Gateway and React checkout' = @{
    #             Tasks = [ordered]@{
    #                 'Implement WebClient order placement' = 3
    #                 'Create product and quantity selection UI' = 3
    #                 'Create the trusted checkout summary' = 2
    #                 'Handle order success and failure states' = 2
    #             }
    #         }
    #         'US05-WP05 - Order-placement story wrap-up' = @{
    #             Tasks = [ordered]@{
    #                 'Verify clients cannot submit a trusted total' = 2
    #                 'Test insufficient stock and zero quantity' = 2
    #                 'Test missing Customer and Product cases' = 2
    #                 'Verify inventory changes after a successful order' = 3
    #                 'Capture order-placement evidence' = $null
    #             }
    #         }
    #     }
    # }

    # 'US06 - View and cancel orders' = @{
    #     WorkPackages = [ordered]@{
    #         'US06-WP01 - Order history and cancellation contract' = @{
    #             Tasks = [ordered]@{
    #                 'Define the Customer order-history query contract' = 1
    #                 'Define cancellation eligibility and authorization' = 2
    #                 'Decide and document stock-restoration behaviour' = 2
    #             }
    #         }
    #         'US06-WP02 - Order history marketplace service' = @{
    #             Tasks = [ordered]@{
    #                 'Implement reactive order-history and detail queries' = 3
    #                 'Implement the cancellation service rule' = 3
    #                 'Implement stock restoration if required' = 3
    #                 'Add history and cancellation tests' = 3
    #             }
    #         }
    #         'US06-WP03 - Order history Thymeleaf workflow' = @{
    #             Tasks = [ordered]@{
    #                 'Create the Customer order-history page' = 2
    #                 'Create the Order detail and status page' = 2
    #                 'Add the conditional cancel action' = 2
    #             }
    #         }
    #         'US06-WP04 - Order history gateway and React' = @{
    #             Tasks = [ordered]@{
    #                 'Proxy order history, detail, and cancel endpoints' = 3
    #                 'Create React order-history and detail views' = 3
    #                 'Implement cancellation with pending and error states' = 2
    #             }
    #         }
    #         'US06-WP05 - Order history story wrap-up' = @{
    #             Tasks = [ordered]@{
    #                 'Test own-order versus another Customer access' = 2
    #                 'Test missing Order behaviour' = 1
    #                 'Test eligible and ineligible cancellation' = 2
    #                 'Capture order-history acceptance evidence' = $null
    #             }
    #         }
    #     }
    # }

    'US07 - Administer records and order progression' = @{
        WorkPackages = [ordered]@{
            'US07-WP01 - Administration contract' = @{
                Tasks = [ordered]@{
                    'Confirm permitted administrator actions' = 1
                    'Define the valid order-status transition table' = 2
                    'Define response codes and audit evidence needs' = 1
                }
            }
            'US07-WP02 - Status policy and administration APIs' = @{
                Tasks = [ordered]@{
                    'Implement the central order-transition policy' = 3
                    'Implement reactive order-status updates' = 3
                    'Implement required record-administration endpoints' = 3
                    'Add transition and authorization tests' = 3
                }
            }
            'US07-WP03 - Thymeleaf administration pages' = @{
                Tasks = [ordered]@{
                    'Create administrator dashboard and list pages' = 3
                    'Add Seller status controls' = 2
                    'Add Order status controls' = 2
                }
            }
            'US07-WP04 - Gateway and React administration' = @{
                Tasks = [ordered]@{
                    'Proxy protected administration actions' = 3
                    'Create the React administrator dashboard' = 3
                    'Implement guarded Seller and Order controls' = 2
                }
            }
            'US07-WP05 - Administration story wrap-up' = @{
                Tasks = [ordered]@{
                    'Test every valid Order transition' = 2
                    'Test invalid Order transitions' = 2
                    'Test Customer and Seller permission boundaries' = 2
                    'Update the demonstration matrix' = $null
                }
            }
        }
    }

    'US08 - Authenticate and authorize users' = @{
        WorkPackages = [ordered]@{
            'US08-WP01 - Security decision' = @{
                Tasks = [ordered]@{
                    'Select the smallest course-compliant authentication approach' = 2
                    'Define Seller, Customer, and Admin roles' = 1
                    'Define the protected-route authorization matrix' = 2
                    'Document credential and secret handling' = 1
                }
            }
            'US08-WP02 - Microservice 1 security' = @{
                Tasks = [ordered]@{
                    'Configure Spring Security' = 5
                    'Create encoded demo-user credentials' = 2
                    'Create the Thymeleaf login workflow' = 3
                    'Protect required Thymeleaf and REST resources' = 3
                }
            }
            'US08-WP03 - API and gateway security path' = @{
                Tasks = [ordered]@{
                    'Implement the chosen React authentication path' = 5
                    'Forward or enforce identity consistently in Microservice 2' = 3
                    'Configure credential-aware CORS safely' = 2
                }
            }
            'US08-WP04 - React role experience' = @{
                Tasks = [ordered]@{
                    'Create the React login and session experience' = 3
                    'Render navigation based on the current role' = 2
                    'Hide unavailable actions without relying on UI authorization' = 2
                }
            }
            'US08-WP05 - Security verification' = @{
                Tasks = [ordered]@{
                    'Test authenticated and unauthenticated requests' = 2
                    'Test authorized and forbidden role paths' = 3
                    'Verify secrets and credentials are absent from evidence' = $null
                    'Capture security acceptance evidence' = $null
                }
            }
        }
    }

    'US09 - Verify, demonstrate, and submit' = @{
        WorkPackages = [ordered]@{
            'US09-WP01 - Regression and Postman' = @{
                Tasks = [ordered]@{
                    'Run the complete CRUD and negative Postman collection' = 3
                    'Run unit, API, and integration tests' = 3
                    'Record and triage remaining defects' = $null
                }
            }
            'US09-WP02 - Integrated testbed' = @{
                Tasks = [ordered]@{
                    'Prepare the clean demonstration database and sample data' = 2
                    'Verify the documented startup order' = 2
                    'Run service-outage and recovery tests' = 3
                    'Verify required browser compatibility' = 1
                    'Update the final shared environment' = 2
                }
            }
            'US09-WP03 - Documentation wrap-up' = @{
                Tasks = [ordered]@{
                    'Finalize the README and startup guide' = $null
                    'Finalize the API contract and decision log' = $null
                    'Organize screenshots and test evidence' = $null
                    'Complete the contribution matrix and rubric checklist' = $null
                }
            }
            'US09-WP04 - Demo and reflection support' = @{
                Tasks = [ordered]@{
                    'Assign demonstration segments to team members' = $null
                    'Run a timed demonstration rehearsal' = 2
                    'Prepare answers to likely technical questions' = $null
                    'Give every member evidence for the individual reflection' = $null
                }
            }
            'US09-WP05 - Release and submission' = @{
                Tasks = [ordered]@{
                    'Create and tag the tested release' = $null
                    'Create the correctly named submission folder and archive' = $null
                    'Download and verify the submitted archive' = $null
                    'Confirm every member submitted the individual reflection' = $null
                }
            }
        }
    }
}

$OptionalStories = [ordered]@{
    'US10 - Optional innovation' = @{
        WorkPackages = [ordered]@{
            'US10-WP01 - Select one enhancement' = @{
                Tasks = [ordered]@{
                    'Compare low-risk enhancement options against remaining time' = 1
                    'Select one enhancement and define its acceptance criteria' = 1
                    'Obtain professor approval if the enhancement changes scope' = $null
                }
            }
            'US10-WP02 - Implement the enhancement end to end' = @{
                Tasks = [ordered]@{
                    'Implement the minimum required model changes' = 2
                    'Implement the minimum required API changes' = 2
                    'Implement the minimum required UI changes' = 2
                }
            }
            'US10-WP03 - Test and demonstrate the enhancement' = @{
                Tasks = [ordered]@{
                    'Test the enhancement acceptance criteria' = 2
                    'Run regression tests for affected required workflows' = 2
                    'Add the enhancement to the demo only if stable' = $null
                }
            }
        }
    }
}

$CommonParameters = @{
    Repository      = $Repository
    ProjectName     = $ProjectName
    StoryPointField = $StoryPointField
}

# Safe preview: these commands do not create issues.
# New-GHIssueHierarchy -Hierarchy $FoundationStories -Milestone 'Foundation' @CommonParameters -Status 'Ready' -PreviewOnly
New-GHIssueHierarchy -Hierarchy $RequiredStories -Milestone 'Requirements' @CommonParameters -Status 'Backlog' 
# New-GHIssueHierarchy -Hierarchy $OptionalStories -Milestone 'Above&Beyond' @CommonParameters -Status 'Backlog' -PreviewOnly
# After reviewing the preview, remove -PreviewOnly from ONE command at a time.
# Recommended creation order:
# 1. FoundationStories
# 2. RequiredStories
# 3. OptionalStories only if the required scope is safely on track

