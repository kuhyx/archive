#ifndef MISC_HPP
#define MISC_HPP
#include <iostream>

void print(const std::string s);
std::string fileBufferToString(const std::string filePath, std::ifstream &file);
#endif