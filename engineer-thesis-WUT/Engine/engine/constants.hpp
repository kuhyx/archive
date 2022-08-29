#ifndef CONSTANTS_HPP
#include <iostream>
#include <string_view>

namespace constants 
{
    // best practice is to use inline constexpr std::string_view but glfwCreateWindow takes only char* as input
    inline const char* MAIN_WINDOW_NAME { "Match" }; 
    inline constexpr int MAIN_WINDOW_WIDTH { 800 };
    inline constexpr int MAIN_WINDOW_HEIGHT { 600 };

}

#endif