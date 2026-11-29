# CARVAULT --- Testing Log (26I-3052)

Record the results of manual browser tests for your three assigned
pages. Run each test on desktop and mobile where applicable. Update the
status only after checking the actual website.

  -------------------------------------------------------------------------------------------
  **Test ID**    **Page /         **Steps Taken**             **Expected       **Status**
                 Feature**                                    Result**         
  -------------- ---------------- --------------------------- ---------------- --------------
  T-01           Explore Our      Open `pages/brands.html` in The page loads   Pending
                 Brands --- Page  the browser.                correctly and    Browser Check
                 Loading                                      displays the     
                                                              brand section    
                                                              without missing  
                                                              content or       
                                                              broken layout.   

  T-02           Brand Search     Enter a brand name in the   Matching brand   Pending
                                  brand search field.         results are      Browser Check
                                                              shown. If no     
                                                              brand matches,   
                                                              the page handles 
                                                              the empty result 
                                                              clearly.         

  T-03           Brand Card       Select a brand card or its  The website      Pending
                 Navigation       action link.                opens the        Browser Check
                                                              correct brand    
                                                              collection page. 

  T-04           Porsche Page     Open `pages/porsche.html`   The Porsche page Pending
                 Loading          directly and through the    opens correctly  Browser Check
                                  brand navigation.           and displays its 
                                                              brand            
                                                              information and  
                                                              car collection.  

  T-05           Porsche Page     Use the page navigation     Each link opens  Pending
                 Navigation       links and available car     its intended     Browser Check
                                  links/buttons.              page or section  
                                                              without a broken 
                                                              link.            

  T-06           New Arrivals     Open                        The What's Next  Pending
                 Page Loading     `pages/new-arrivals.html`   -- New Arrivals  Browser Check
                                  in the browser.             page loads and   
                                                              displays its     
                                                              content          
                                                              correctly.       

  T-07           New Arrivals     Use the recommendation quiz The quiz         Pending
                 Recommendation   and select the available    responds to the  Browser Check
                 Quiz             answers.                    selected answers 
                                                              and displays the 
                                                              intended         
                                                              recommendation   
                                                              or result.       

  T-08           Shared           Open each of the three      Navigation       Pending
                 Navigation       pages and use the shared    remains          Browser Check
                                  navigation links.           available and    
                                                              links lead to    
                                                              the correct      
                                                              website pages.   

  T-09           Desktop Layout   Open all three pages at     Text, images,    Pending
                                  desktop browser width.      cards and        Browser Check
                                                              sections are     
                                                              aligned          
                                                              properly, with   
                                                              no unwanted      
                                                              overlap or       
                                                              horizontal       
                                                              scrolling.       

  T-10           Mobile           Resize the browser to       Content adjusts  Pending
                 Responsiveness   approximately `375px` width to the smaller   Browser Check
                                  and check all three pages.  screen,          
                                                              navigation       
                                                              works, and cards 
                                                              and sections fit 
                                                              without          
                                                              horizontal       
                                                              scrolling.       
  -------------------------------------------------------------------------------------------

## Testing Notes

-   **Browser:** \[Add browser name\]
-   **Desktop screen size:** \[Add screen size\]
-   **Mobile screen size:** \[Add screen size\]
-   **Testing date:** \[Add date\]
-   **Tested by:** \[Add name and roll number\]

## Issues Found

  -----------------------------------------------------------------------
  **Test ID**       **Issue           **Action Taken**  **Retest Result**
                    Observed**                          
  ----------------- ----------------- ----------------- -----------------
  \[Test ID\]       \[Describe the    \[Describe the    \[Pass / Fail /
                    issue, if any\]   fix, or write "No Not Retested\]
                                      change            
                                      required"\]       

  -----------------------------------------------------------------------

**Important:** Keep the status as `Pending Browser Check` until you
actually perform the test. Change it to `Passed` or `Failed` based on
the result. Do not mark a test as passed without checking it in the
browser.
